
import "dotenv/config";
import mongoose from "mongoose";
import app from "./app.js";
import connectDB from "./config/db.js";

const PORT = Number(process.env.PORT || 5000);

let server;
let isShuttingDown = false;

const shutdown = async (signal) => {
    if (isShuttingDown) return;

    isShuttingDown = true;

    console.log(`${signal} received. Shutting down...`);

    const forceShutdown = setTimeout(() => {
        console.error("Shutdown timeout exceeded");
        process.exit(1);
    }, 10000);

    forceShutdown.unref();

    try {
        if (server) {
            await new Promise((resolve, reject) => {
                server.close((error) => {
                    if (error) {
                        reject(error);
                    } else {
                        resolve();
                    }
                });
            });

            console.log("HTTP server closed");
        }

        await mongoose.disconnect();

        console.log("MongoDB connection closed");

        clearTimeout(forceShutdown);

        process.exit(0);

    } catch (error) {
        console.error("Shutdown failed:", error.name);
        process.exit(1);
    }
};

const startServer = async () => {
    try {
        if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
            throw new Error("Invalid PORT configuration");
        }

        await connectDB();

        server = app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
            console.log(`Environment: ${process.env.NODE_ENV}`);
        });

        server.on("error", (error) => {
            console.error(
                "HTTP server failed:",
                error.code || error.name
            );

            process.exit(1);
        });

        process.on("SIGINT", () => shutdown("SIGINT"));
        process.on("SIGTERM", () => shutdown("SIGTERM"));

    } catch (error) {
        console.error("Application startup failed:", error.name);
        process.exit(1);
    }
};

startServer();
