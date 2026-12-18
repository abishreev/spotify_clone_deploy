import { getPool, parseDatabaseSecret } from "../config/db";
import { parseJwtSecret } from "../config/jwt";

describe("parseDatabaseSecret", () => {
    it("reads a standard RDS PostgreSQL secret", () => {
        const config = parseDatabaseSecret(JSON.stringify({
            engine: "postgres",
            host: "db.example.amazonaws.com",
            port: 5432,
            username: "spotify",
            password: "db-password",
            dbname: "spotify"
        }));

        expect(config).toMatchObject({
            host: "db.example.amazonaws.com",
            port: 5432,
            user: "spotify",
            password: "db-password",
            database: "spotify"
        });
    });

    it("accepts the documented DB_* JSON field names", () => {
        const config = parseDatabaseSecret(JSON.stringify({
            DB_HOST: "db.example.amazonaws.com",
            DB_PORT: 5432,
            DB_NAME: "spotify",
            DB_USER: "spotify",
            DB_PASSWORD: "db-password"
        }));

        expect(config).toMatchObject({
            host: "db.example.amazonaws.com",
            port: 5432,
            user: "spotify",
            password: "db-password",
            database: "spotify"
        });
    });

    it("rejects malformed or incomplete secrets without exposing supplied values", () => {
        expect(() => parseDatabaseSecret("not-json")).toThrow(
            "The database secret must contain valid JSON"
        );
        const parse = () => parseDatabaseSecret(JSON.stringify({
            host: "db.example.amazonaws.com",
            username: "spotify",
            dbname: "spotify",
            password: "do-not-log-this"
        }));

        expect(parse).toThrow(
            "The database secret must include valid DB_HOST, DB_PORT, DB_NAME, DB_USER, and DB_PASSWORD fields"
        );
        try {
            parse();
        } catch (error) {
            expect((error as Error).message).not.toContain("do-not-log-this");
        }
    });

    it("does not construct a production pool before secret initialization", () => {
        const previousSecretId = process.env.DB_SECRET_ID;
        process.env.DB_SECRET_ID = "test-database-secret";

        try {
            expect(() => getPool()).toThrow(
                "The PostgreSQL pool is not initialized; await initializeDatabase() first"
            );
        } finally {
            if (previousSecretId === undefined) {
                delete process.env.DB_SECRET_ID;
            } else {
                process.env.DB_SECRET_ID = previousSecretId;
            }
        }
    });
});

describe("parseJwtSecret", () => {
    it("reads a JWT signing secret from JSON", () => {
        const secret = "a-jwt-signing-secret-that-is-long-enough";

        expect(parseJwtSecret(JSON.stringify({ JWT_SECRET: secret }))).toBe(secret);
    });

    it("rejects a short JWT secret without exposing it", () => {
        expect(() => parseJwtSecret(JSON.stringify({ JWT_SECRET: "short" })))
            .toThrow("The JWT secret must be a string of at least 32 characters");
    });

    it("accepts a plain-text JWT secret", () => {
        const secret = "a-plain-text-jwt-secret-over-thirty-two-characters";

        expect(parseJwtSecret(secret)).toBe(secret);
    });
});
