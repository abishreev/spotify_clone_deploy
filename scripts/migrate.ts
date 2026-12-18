import { readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { closeDatabase, getPool, initializeDatabase } from "../config/db";

const applyMigrations = async (): Promise<void> => {
    await initializeDatabase();
    const client = await getPool().connect();

    try {
        await client.query(`
            CREATE TABLE IF NOT EXISTS schema_migrations (
                name TEXT PRIMARY KEY,
                applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
            )
        `);

        const directory = resolve(process.cwd(), "migrations");
        const migrations = (await readdir(directory))
            .filter(name => name.endsWith(".sql"))
            .sort();

        for (const name of migrations) {
            const applied = await client.query(
                "SELECT 1 FROM schema_migrations WHERE name = $1",
                [name]
            );
            if (applied.rowCount) {
                continue;
            }

            const sql = await readFile(resolve(directory, name), "utf8");
            await client.query(sql);
            await client.query(
                "INSERT INTO schema_migrations (name) VALUES ($1)",
                [name]
            );
            console.log(`Applied database migration ${name}`);
        }
    } finally {
        client.release();
    }
};

const run = async (): Promise<void> => {
    try {
        await applyMigrations();
    } catch (error) {
        console.error("Database migrations failed:", error);
        process.exitCode = 1;
    } finally {
        try {
            await closeDatabase();
        } catch (error) {
            console.error("Unable to close the PostgreSQL pool:", error);
            process.exitCode = 1;
        }
    }
};

void run();
