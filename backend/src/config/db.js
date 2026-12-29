const mongoose = require("mongoose");
const { env } = require("./env");

const connectDB = async () => {
  mongoose.set("strictQuery", true);

  const connection = await mongoose.connect(env.mongodbUri, {
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
  });

  const isAtlas = env.mongodbUri.startsWith("mongodb+srv://");
  console.log(
    `MongoDB connected (${isAtlas ? "Atlas" : "Standalone/URI"}): ${connection.connection.host}/${connection.connection.name}`
  );

  return connection;
};

const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    console.log("MongoDB connection closed.");
  }
};

module.exports = { connectDB, disconnectDB };
