
import mongoose from "mongoose";

mongoose.connection.on("disconnected", () => {
    console.warn("MongoDB disconnected");
});

mongoose.connection.on("reconnected", () => {
    console.log("MongoDB reconnected");
});

mongoose.connection.on("error", (error) => {
    console.error("MongoDB connection error:", error.name);
});

const connectDB = async () => {
    const uri = process.env.MONGODB_URI;

    if (!uri || !uri.trim()) {
        throw new Error("MONGODB_URI is not configured");
    }

    const connectionInstance = await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 10000,
        maxPoolSize: 10,
        autoIndex: false
    });

    console.log(
        `MongoDB connected: ${connectionInstance.connection.host}`
    );

    console.log(
        `Database name: ${connectionInstance.connection.name}`
    );

    return connectionInstance;
};

export default connectDB;
