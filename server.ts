
import app from "./app";
import { closeDatabase, initializeDatabase } from "./config/db";
import { getJwtSecret, initializeJwtSecret } from "./config/jwt";

const startServer = async () => {
    try {
        await initializeJwtSecret();
        getJwtSecret();
        await initializeDatabase();
        const port = Number(process.env.PORT ?? 3000);
        if (!Number.isInteger(port) || port < 1 || port > 65535) {
            throw new Error("PORT must be an integer between 1 and 65535");
        }

        // Start Express server
        const server = app.listen(port, () => {
            console.log(`Spotify Backend running on port ${port}`);
        });

        // Graceful shutdown
        const shutdown = (signal: string) => {
            console.log(`${signal} received`);

            server.close(() => {
                void closeDatabase().then(() => {
                    console.log("Spotify server closed");
                    process.exit(0);
                }).catch((error: unknown) => {
                    console.error("Unable to close PostgreSQL pool:", error);
                    process.exit(1);
                });
            });
        };

        process.on("SIGTERM", () => shutdown("SIGTERM"));
        process.on("SIGINT", () => shutdown("SIGINT"));

    } catch (error) {
        console.error("Unable to start server:", error);
        process.exit(1);
    }
};

startServer();
