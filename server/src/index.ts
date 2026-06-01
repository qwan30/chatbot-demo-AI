import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import { apiRouter } from "./interface/routes.js";
import { runMigrations } from "./infrastructure/migrate.js";

// Try to load .env from workspace root first, then from server/ folder, then default config
const rootEnv = path.resolve(process.cwd(), ".env");
const parentEnv = path.resolve(process.cwd(), "../.env");
const localEnv = path.resolve(process.cwd(), "server/.env");

if (fs.existsSync(rootEnv)) {
  dotenv.config({ path: rootEnv });
} else if (fs.existsSync(parentEnv)) {
  dotenv.config({ path: parentEnv });
} else if (fs.existsSync(localEnv)) {
  dotenv.config({ path: localEnv });
} else {
  dotenv.config();
}

// Run database migrations programmatically on startup
runMigrations();

const app = express();
const PORT = process.env.PORT || 3000;

// Dynamic CORS configurations supporting both local development and production URLs
const allowedOrigins = ["http://localhost:5173", "http://127.0.0.1:5173"];
if (process.env.FRONTEND_URL) {
  allowedOrigins.push(process.env.FRONTEND_URL);
}
if (process.env.ALLOWED_ORIGINS) {
  allowedOrigins.push(...process.env.ALLOWED_ORIGINS.split(",").map(o => o.trim()));
}

app.use(cors({
  origin: (origin, callback) => {
    // Allow server-to-server or local tool requests with no origin header
    if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes("*")) {
      callback(null, true);
    } else {
      callback(new Error(`Origin ${origin} not allowed by CORS`));
    }
  },
  credentials: true
}));

app.use(express.json());

// Observability request tracker logging middleware (matching docs/ARCHITECTURE.md)
let reqCounter = 0;
app.use((req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  const requestId = `REQ-${++reqCounter}`;
  
  res.on("finish", () => {
    const duration = Date.now() - start;
    const logLine = {
      timestamp: new Date().toISOString(),
      level: "INFO",
      request_id: requestId,
      user_id: "client_123", // Simulated authentication context
      action: `${req.method} ${req.originalUrl}`,
      duration_ms: duration,
      status_code: res.statusCode,
      message: `HTTP ${req.method} request to ${req.originalUrl} completed with status ${res.statusCode} in ${duration}ms`
    };
    console.log(JSON.stringify(logLine));
  });
  
  next();
});

// Register api router endpoints
app.use("/api/v1", apiRouter);

// Health check endpoint
app.get("/health", (req: Request, res: Response) => {
  res.status(200).json({ status: "OK", time: new Date().toISOString() });
});

// Error handling middleware
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error("Unhandled server error:", err);
  res.status(500).json({
    error: "Internal Server Error",
    message: err.message || "An unexpected error occurred"
  });
});

app.listen(PORT, () => {
  console.log(`=========================================`);
  console.log(`🚀 AITasker Server started on port ${PORT}`);
  console.log(`📌 API base URL: http://localhost:${PORT}/api/v1`);
  console.log(`=========================================`);
});
