"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const env_1 = require("./env");
const connectToMongoDataBase = async () => {
    const connection = mongoose_1.default.connection;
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
        await mongoose_1.default.connect(env_1.MONGO_URL);
        console.log("MongoDB connected successfully!");
        console.log(`Database Name: ${connection.name}`);
        console.log(`Host: ${connection.host}`);
    }
    catch (error) {
        console.error("Could not connect to Database:", error);
        process.exit(1);
    }
    process.on("SIGINT", async () => {
        await mongoose_1.default.connection.close();
        console.log("MongoDB connection closed on app termination");
        process.exit(0);
    });
};
exports.default = connectToMongoDataBase;
