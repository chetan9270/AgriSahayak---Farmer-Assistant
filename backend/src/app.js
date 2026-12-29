const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const { env } = require("./config/env");
const { sendSuccess } = require("./utils/response");
const { getAiHealth } = require("./services/aiService");
const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");

const authRoutes = require("./routes/authRoutes");
const farmRoutes = require("./routes/farmRoutes");
const aiRoutes = require("./routes/aiRoutes");
const schemeRoutes = require("./routes/schemeRoutes");

const app = express();

const allowedOrigins = env.frontendUrl
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow non-browser tools (e.g., PowerShell Invoke-RestMethod, curl) with no Origin header
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      return callback(null, false);
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// Health check endpoint (useful for Phase 1 verification and deployment monitoring)
app.get("/api/health", async (_req, res) => {
  const mongoStates = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };

  const aiStatus = await getAiHealth();

  return sendSuccess(res, {
    message: "AgriSahayak backend is running.",
    data: {
      service: "agrisahayak-backend",
      environment: env.nodeEnv,
      mongodb: mongoStates[mongoose.connection.readyState] || "unknown",
      aiService: aiStatus ? "reachable" : "unreachable",
      aiDetails: aiStatus,
      timestamp: new Date().toISOString(),
    },
  });
});

// Core API routes
app.use("/api/auth", authRoutes);
app.use("/api/farms", farmRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/schemes", schemeRoutes);

// 404 & centralized error handler
app.use(notFound);
app.use(errorHandler);

module.exports = app;
