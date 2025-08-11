/** @format */

import express from "express";
import cors from "cors";
import helmet from "helmet";
import { registerRoutes } from "./src/routes";

const serverless = require("serverless-http");

// Polyfill crypto for Lambda environment
if (typeof global.crypto === "undefined") {
  global.crypto = require("crypto").webcrypto || require("crypto");
}

console.log("🚀 ExamAssist Lambda API Starting");
console.log("Environment:", process.env.NODE_ENV || "production");
console.log("Frontend URL:", process.env.FRONTEND_URL);
console.log(
  "OAuth Configured:",
  !!(process.env.OAUTH_CLIENT_ID && process.env.OAUTH_CLIENT_SECRET)
);
console.log("DynamoDB Tables:", {
  users: process.env.DYNAMODB_USERS_TABLE,
  exams: process.env.DYNAMODB_EXAMS_TABLE,
  questions: process.env.DYNAMODB_QUESTIONS_TABLE,
  sessions: process.env.DYNAMODB_SESSIONS_TABLE,
});

// Create Express app
const app = express();

// Middleware setup
app.use(helmet({ contentSecurityPolicy: false }));
app.use(
  cors({
    origin: "*",
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "Cookie"],
  })
);

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.path} ${res.statusCode} in ${duration}ms`);
  });
  next();
});

// Basic health endpoints
app.get("/", (req, res) => {
  res.json({
    message: "ExamAssist Backend API - Production Lambda",
    status: "running",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "production",
    version: "1.0.0",
    oauth_configured: !!(process.env.OAUTH_CLIENT_ID && process.env.OAUTH_CLIENT_SECRET),
    dynamodb_configured: !!process.env.DYNAMODB_USERS_TABLE,
  });
});

app.get("/health", (req, res) => {
  res.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "production",
  });
});

// Initialize your real routes
let routesInitialized = false;
let routePromise: Promise<any> | null = null;

async function initializeRoutes() {
  if (routesInitialized) return;
  if (routePromise) return routePromise;

  console.log("🔧 Initializing real routes and authentication...");

  routePromise = registerRoutes(app)
    .then(() => {
      routesInitialized = true;
      console.log("✅ Real routes initialized successfully");
    })
    .catch((error) => {
      console.error("❌ Failed to initialize routes:", error);

      // If routes fail to initialize, add fallback endpoints
      app.get("/api/fallback-health", (req, res) => {
        res.json({
          message: "Routes initialization failed, using fallback",
          error: error.message,
          timestamp: new Date().toISOString(),
        });
      });

      throw error;
    });

  return routePromise;
}

// Create a promise to handle the Express app initialization
let appPromise: Promise<express.Application> | null = null;

async function getApp() {
  if (appPromise) return appPromise;

  appPromise = initializeRoutes()
    .then(() => {
      console.log("✅ Express app fully configured with real routes");

      // Global error handler (add after routes)
      app.use(
        (err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
          console.error("Global error handler:", err);
          res.status(err.status || 500).json({
            success: false,
            error: err.message || "Internal server error",
            stack: process.env.NODE_ENV === "development" ? err.stack : undefined,
          });
        }
      );

      // 404 handler (add after all routes)
      app.use("*", (req, res) => {
        console.log(`404 - Route not found: ${req.method} ${req.originalUrl}`);
        res.status(404).json({
          success: false,
          error: "Route not found",
          path: req.originalUrl,
          method: req.method,
          note: "Check if the endpoint exists and authentication is properly configured",
        });
      });

      return app;
    })
    .catch((error) => {
      console.error("❌ Failed to initialize app:", error);

      // Return app with basic error endpoint if full initialization fails
      app.get("/api/init-error", (req, res) => {
        res.status(500).json({
          error: "Application initialization failed",
          message: error.message,
          timestamp: new Date().toISOString(),
          note: "Check Lambda logs for detailed error information",
        });
      });

      return app;
    });

  return appPromise;
}

// Lambda handler
export const handler = async (event: any, context: any) => {
  console.log("📥 Lambda request:", event.httpMethod, event.path);

  try {
    const expressApp = await getApp();
    const serverlessApp = serverless(expressApp, {
      request: (request: any, event: any, context: any) => {
        // Add Lambda context to request for debugging
        request.lambda = { event, context };
      },
    });

    const result = await serverlessApp(event, context);

    console.log("✅ Lambda response:", {
      statusCode: result.statusCode,
      path: event.path,
    });

    return result;
  } catch (error) {
    console.error("❌ Lambda handler error:", error);
    return {
      statusCode: 500,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": process.env.FRONTEND_URL || "*",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
        "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      },
      body: JSON.stringify({
        error: "Lambda handler error",
        message: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      }),
    };
  }
};
