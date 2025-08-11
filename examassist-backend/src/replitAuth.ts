/** @format */

import * as client from "openid-client";
import { Strategy, type VerifyFunction } from "openid-client/passport";
import passport from "passport";
import session from "express-session";
import type { Express, RequestHandler } from "express";
import memoize from "memoizee";
import { storage } from "./storage";

if (!process.env.OAUTH_ISSUER_URL) {
  throw new Error("OAUTH_ISSUER_URL is required");
}
if (!process.env.OAUTH_CLIENT_ID) {
  throw new Error("OAUTH_CLIENT_ID is required");
}
if (!process.env.OAUTH_CLIENT_SECRET) {
  throw new Error("OAUTH_CLIENT_SECRET is required");
}
if (!process.env.SESSION_SECRET) {
  throw new Error("SESSION_SECRET is required");
}

const getOidcConfig = memoize(
  async () => {
    console.log("OAUTH_CLIENT_ID:", process.env.OAUTH_CLIENT_ID ? "Set" : "Not set");
    console.log("OAUTH_CLIENT_SECRET:", process.env.OAUTH_CLIENT_SECRET ? "Set" : "Not set");
    console.log("OAUTH_ISSUER_URL:", process.env.OAUTH_ISSUER_URL);

    return await client.discovery(
      new URL(process.env.OAUTH_ISSUER_URL!),
      process.env.OAUTH_CLIENT_ID!,
      process.env.OAUTH_CLIENT_SECRET!
    );
  },
  { maxAge: 3600 * 1000 }
);

export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000;

  try {
    const connectDynamoDB = require("connect-dynamodb");
    const DynamoDBStore = connectDynamoDB(session);

    const sessionStore = new DynamoDBStore({
      table: process.env.DYNAMODB_SESSIONS_TABLE || "examassist-sessions",
      AWSConfigJSON: {
        region: process.env.AWS_REGION || "eu-west-2",
      },
      ttl: Math.floor(sessionTtl / 1000),
      hashKey: "id",
      prefix: "sess:",
    });

    console.log("Using DynamoDB store for sessions");

    const frontendUrl = process.env.FRONTEND_URL || process.env.CLOUDFRONT_URL;
    const isProduction = process.env.NODE_ENV === "production";

    let cookieDomain;
    if (frontendUrl) {
      try {
        const url = new URL(frontendUrl);
        cookieDomain = url.hostname;
        if (cookieDomain.includes(".")) {
          cookieDomain = "." + cookieDomain.split(".").slice(-2).join(".");
        }
      } catch (e) {
        console.warn("Could not parse frontend URL for cookie domain");
      }
    }

    return session({
      secret: process.env.SESSION_SECRET!,
      store: sessionStore,
      resave: false,
      saveUninitialized: true, // IMPORTANT: Set to true for OAuth state
      name: "connect.sid", // Use standard name
      cookie: {
        httpOnly: false, // IMPORTANT: Set to false for cross-domain
        secure: false, // IMPORTANT: Set to false for localhost testing
        maxAge: sessionTtl,
        sameSite: "none", // IMPORTANT: Required for cross-domain
        domain: undefined, // IMPORTANT: Don't set domain for localhost
        path: "/",
      },
    });
  } catch (error) {
    console.error("Failed to setup DynamoDB sessions:", error);
    throw error;
  }
}

function updateUserSession(
  user: any,
  tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers
) {
  user.claims = tokens.claims();
  user.access_token = tokens.access_token;
  user.refresh_token = tokens.refresh_token;
  user.expires_at = user.claims?.exp;
}

async function upsertUser(claims: any) {
  await storage.upsertUser({
    id: claims["sub"],
    email: claims["email"],
    firstName: claims["given_name"] || claims["first_name"],
    lastName: claims["family_name"] || claims["last_name"],
    profileImageUrl: claims["picture"] || claims["profile_image_url"],
  });
}

export async function setupAuth(app: Express) {
  // IMPORTANT: Set trust proxy for session handling
  app.set("trust proxy", 1);

  app.use(getSession());
  app.use(passport.initialize());
  app.use(passport.session());

  const config = await getOidcConfig();

  const verify: VerifyFunction = async (
    tokens: client.TokenEndpointResponse & client.TokenEndpointResponseHelpers,
    verified: passport.AuthenticateCallback
  ) => {
    const user = {};
    updateUserSession(user, tokens);
    await upsertUser(tokens.claims());
    verified(null, user);
  };

  const frontendUrl = process.env.FRONTEND_URL || process.env.CLOUDFRONT_URL;
  const apiUrl = process.env.API_GATEWAY_URL;

  console.log("OAuth Setup Debug:");
  console.log("frontendUrl:", frontendUrl);
  console.log("apiUrl:", apiUrl);
  console.log("callbackURL will be:", `${apiUrl}/api/auth/callback`);

  if (!frontendUrl) {
    throw new Error("FRONTEND_URL or CLOUDFRONT_URL must be set");
  }

  if (!apiUrl) {
    throw new Error("API_GATEWAY_URL must be set");
  }

  const strategy = new Strategy(
    {
      name: "oauth-strategy",
      config,
      scope: "openid email profile",
      callbackURL: `${apiUrl}/api/auth/callback`,
      params: {
        access_type: "offline",
        prompt: "consent",
      },
    },
    verify
  );

  passport.use(strategy);

  passport.serializeUser((user: Express.User, cb) => cb(null, user));
  passport.deserializeUser((user: Express.User, cb) => cb(null, user));

  app.get("/api/auth/login", (req, res, next) => {
    console.log("=== Login Request ===");
    console.log("Session ID:", req.sessionID);
    console.log("Session data:", req.session);
    console.log("Cookie header:", req.headers.cookie);
    console.log("Session store type:", req.sessionStore?.constructor?.name);
    console.log("Login request received");

    // Force session save before OAuth redirect
    req.session.save((err) => {
      if (err) {
        console.error("Session save error during login:", err);
      } else {
        console.log("✅ Session saved successfully during login");
      }

      passport.authenticate("oauth-strategy", {
        scope: ["openid", "email", "profile"],
        accessType: "offline",
        prompt: "consent",
      })(req, res, next);
    });
  });

  app.get("/api/auth/callback", (req, res, next) => {
    console.log("=== OAuth Callback Start ===");
    console.log("Query params:", req.query);
    console.log("Session ID:", req.sessionID);
    console.log("Session data:", req.session);
    console.log("Cookie header:", req.headers.cookie);
    console.log("Session store type:", req.sessionStore?.constructor?.name);
    console.log("Frontend URL:", frontendUrl);

    // Parse the session ID from the cookie to compare
    let cookieSessionId = null;
    if (req.headers.cookie) {
      const match = req.headers.cookie.match(/connect\.sid=([^;]+)/);
      if (match) {
        try {
          const decoded = decodeURIComponent(match[1]);
          const unsigned = decoded.replace(/^s:/, "").split(".")[0];
          cookieSessionId = unsigned;
        } catch (e) {
          console.error("Error parsing cookie session ID:", e);
        }
      }
    }

    console.log("🔍 Session ID from cookie:", cookieSessionId);
    console.log("🔍 Actual session ID:", req.sessionID);
    console.log("🔍 Do they match?", cookieSessionId === req.sessionID);

    // CRITICAL: Check if this session has OAuth state
    if (!req.session || !req.session["accounts.google.com"]) {
      console.error("❌ MISSING OAUTH STATE IN SESSION!");
      console.error("This session has no OAuth state data.");
      console.error("Expected: req.session['accounts.google.com'] should exist");
      console.error("Actual session keys:", req.session ? Object.keys(req.session) : "no session");

      // Try to manually retrieve the session from the store
      if (cookieSessionId && req.sessionStore) {
        console.log("🔄 Attempting manual session retrieval...");
        req.sessionStore.get(cookieSessionId, (err, sessionData) => {
          if (err) {
            console.error("Manual session retrieval error:", err);
          } else {
            console.log("Manual session retrieval result:", sessionData);
          }
        });
      }
    } else {
      console.log("✅ OAuth state found in session:", req.session["accounts.google.com"]);
    }

    passport.authenticate("oauth-strategy", (err, user, info) => {
      console.log("=== Passport Authenticate Result ===");
      console.log("Error:", err);
      console.log("User:", user ? "User object received" : "No user");
      console.log("Info:", info);

      if (err) {
        console.error("Authentication error:", err);
        console.error("Error stack:", err.stack);
        return res.redirect(`${frontendUrl}/auth/error?message=${encodeURIComponent(err.message)}`);
      }

      if (!user) {
        console.error("Authentication failed:", info);
        return res.redirect(`${frontendUrl}/auth/error?message=authentication_failed`);
      }

      req.logIn(user, (loginErr) => {
        if (loginErr) {
          console.error("Login error:", loginErr);
          console.error("Login error stack:", loginErr.stack);
          return res.redirect(
            `${frontendUrl}/auth/error?message=${encodeURIComponent(loginErr.message)}`
          );
        }

        console.log("Authentication successful, session created");
        console.log("Session ID:", req.sessionID);
        console.log("Redirecting to:", frontendUrl);

        return res.redirect(`${frontendUrl}/auth/success`);
      });
    })(req, res, next);
  });

  app.get("/api/auth/logout", (req, res) => {
    console.log("Logout request received");

    req.logout((err) => {
      if (err) {
        console.error("Logout error:", err);
        return res.status(500).json({ error: "Logout failed" });
      }

      req.session.destroy((destroyErr) => {
        if (destroyErr) {
          console.error("Session destroy error:", destroyErr);
        }

        res.clearCookie("connect.sid");

        try {
          const logoutUrl = client.buildEndSessionUrl(config, {
            client_id: process.env.OAUTH_CLIENT_ID!,
            post_logout_redirect_uri: frontendUrl,
          });
          console.log("Redirecting to OAuth logout:", logoutUrl.href);
          res.redirect(logoutUrl.href);
        } catch (error: any) {
          if (error.code === "OAUTH_MISSING_SERVER_METADATA") {
            console.log(
              "OAuth provider does not support end_session_endpoint, redirecting to frontend"
            );
            res.redirect(`${frontendUrl}/auth/logout`);
          } else {
            console.error("Unexpected logout error:", error);
            res.redirect(`${frontendUrl}/auth/logout`);
          }
        }
      });
    });
  });

  app.get("/api/auth/status", (req, res) => {
    const isAuthenticated = req.isAuthenticated();
    console.log("Auth status check:", isAuthenticated);
    console.log("Session ID:", req.sessionID);
    console.log("User:", req.user ? "Present" : "Not present");

    res.json({
      authenticated: isAuthenticated,
      user: req.user || null,
      sessionId: req.sessionID,
    });
  });
}

export const isAuthenticated: RequestHandler = async (req, res, next) => {
  console.log("=== Auth Middleware Check ===");
  console.log("Session ID:", req.sessionID);
  console.log("Is authenticated:", req.isAuthenticated());
  console.log("User present:", !!req.user);

  const user = req.user as any;

  if (!req.isAuthenticated() || !user?.expires_at) {
    console.log("Authentication failed: No session or expires_at");
    return res.status(401).json({
      message: "Unauthorized",
      authenticated: false,
      reason: "no_session",
    });
  }

  const now = Math.floor(Date.now() / 1000);
  console.log("Token expires at:", user.expires_at, "Current time:", now);

  if (now <= user.expires_at) {
    console.log("Token is valid, proceeding");
    return next();
  }

  const refreshToken = user.refresh_token;
  if (!refreshToken) {
    console.log("Token expired and no refresh token");
    return res.status(401).json({
      message: "Unauthorized",
      authenticated: false,
      reason: "token_expired",
    });
  }

  try {
    console.log("Attempting to refresh token");
    const config = await getOidcConfig();
    const tokenResponse = await client.refreshTokenGrant(config, refreshToken);
    updateUserSession(user, tokenResponse);
    console.log("Token refreshed successfully");
    return next();
  } catch (error) {
    console.error("Token refresh failed:", error);
    return res.status(401).json({
      message: "Unauthorized",
      authenticated: false,
      reason: "refresh_failed",
    });
  }
};
