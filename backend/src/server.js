const { env, validateCoreEnv } = require("./config/env");
const { connectDB, disconnectDB } = require("./config/db");
const app = require("./app");

let server;

const startServer = async () => {
  try {
    validateCoreEnv();
    await connectDB();

    server = app.listen(env.port, () => {
      console.log(`AgriSahayak backend listening on http://localhost:${env.port}`);
    });
  } catch (error) {
    console.error("Failed to start AgriSahayak backend:", error.message);
    process.exit(1);
  }
};

const gracefulShutdown = async (signal) => {
  console.log(`\n${signal} received. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  } else {
    await disconnectDB();
    process.exit(0);
  }
};

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

startServer();
