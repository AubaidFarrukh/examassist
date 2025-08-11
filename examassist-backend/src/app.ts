/** @format */

import express from "express";
import cors from "cors";
import helmet from "helmet";
import { registerRoutes } from "./routes";

export async function createApp() {
  const app = express();

  console.log("🚀 Setting up Express app");
  console.log("Environment:", process.env.NODE_ENV || "production");
  console.log("Frontend URL:", process.env.FRONTEND_URL);

  app.use(helmet());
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

  // Basic routes
  app.get("/health", (req, res) => {
    res.json({
      status: "healthy",
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || "production",
    });
  });

  app.get("/test", (req, res) => {
    res.json({ message: "Test route works!" });
  });

  // Register all your routes
  console.log("🔧 Registering routes...");
  await registerRoutes(app);
  console.log("✅ Routes registered successfully");

  // Error handlers
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error("Error:", err);
    res.status(err.status || 500).json({
      success: false,
      error: err.message || "Internal server error",
    });
  });

  app.use("*", (req, res) => {
    console.log(`404 - Route not found: ${req.method} ${req.originalUrl}`);
    res.status(404).json({
      success: false,
      error: "Route not found",
      path: req.originalUrl,
      method: req.method,
    });
  });

  return app;
}
