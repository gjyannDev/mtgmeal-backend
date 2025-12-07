import mongoose from "mongoose";
import { MONGO_URL } from "./env";

const connectToMongoDataBase = async () => {
  const connection = mongoose.connection;

  connection.on("connected", () => {
    console.log("Mongoose event: connected");
  });

  connection.on("error", (err) => {
    console.error("Mongoose event: connection error →", err);
  });

  connection.on("disconnected", () => {
    console.warn("Mongoose event: disconnected");
  });

  try {
    console.log("Connecting to MongoDB...");

    await mongoose.connect(MONGO_URL);

    console.log("MongoDB connected successfully!");
    console.log(`Database Name: ${connection.name}`);
    console.log(`Host: ${connection.host}`);

  } catch (error) {
    console.error("Could not connect to Database:", error);
    process.exit(1);
  }

  process.on("SIGINT", async () => {
    await mongoose.connection.close();

    console.log("MongoDB connection closed on app termination");
    process.exit(0);
  });
};

export default connectToMongoDataBase;
