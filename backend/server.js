import dotenv from "dotenv";

dotenv.config();

import cors from "cors";
import express from "express";
import helmet from "helmet";

import analyzeRoutes from "./routes/analyzeRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import competitorRoutes from "./routes/competitorRoutes.js";
import learningRoutes from "./routes/learningRoutes.js";

import { connectDB } from "./config/db.js";
import { apiLimiter, authLimiter } from "./middleware/rateLimiters.js";

const app = express();

// Render and similar hosts run behind a reverse proxy.
// Trust one proxy hop only in production so rate limiting uses client IPs.
if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

// Security headers.
app.use(helmet());

// Allow only explicitly configured frontend origins.
const allowedOrigins = (
  process.env.CORS_ORIGINS ||
  process.env.FRONTEND_URL ||
  (process.env.NODE_ENV !== "production" ? "http://localhost:5173" : "")
)
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Requests without an Origin header include server-to-server calls and
      // health checks. Browser origins must match the allowlist exactly.
      if (!origin || allowedOrigins.includes(origin.replace(/\/$/, ""))) {
        return callback(null, true);
      }

      return callback(new Error("Origin is not allowed by CORS."));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    optionsSuccessStatus: 204,
  })
);

// Keep request bodies small to reduce unnecessary memory use.
app.use(express.json({ limit: "1mb" }));

// General API protection, with a stricter limit for authentication attempts.
app.use("/api", apiLimiter);
app.use("/api/auth", authLimiter);

// API routes
app.use("/api/analyze", analyzeRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/competitors", competitorRoutes);
app.use("/api/learning", learningRoutes);

// Basic health route.
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "StartForge AI Backend Running 🚀",
  });
});

// Centralized error handling for CORS and malformed JSON.
app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error.message === "Origin is not allowed by CORS.") {
    return res.status(403).json({
      success: false,
      message: "This origin is not allowed.",
    });
  }

  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON request body.",
    });
  }

  if (error.type === "entity.too.large") {
    return res.status(413).json({
      success: false,
      message: "Request body is too large. Maximum allowed size is 1MB.",
    });
  }
  console.error("Unhandled request error:", error.message);

  return res.status(500).json({
    success: false,
    message: "An unexpected server error occurred.",
  });
});

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    if (process.env.NODE_ENV === "production" && allowedOrigins.length === 0) {
      console.warn("CORS_ORIGINS is not configured; browser requests with an Origin header will be blocked.");
    }

    await connectDB();

    app.listen(PORT, () => {
      console.log(`StartForge AI backend listening on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server failed to start:", error.message);
    process.exit(1);
  }
}

startServer();
