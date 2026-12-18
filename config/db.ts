import * as dotenv from "dotenv";
import {
    GetSecretValueCommand,
    SecretsManagerClient
} from "@aws-sdk/client-secrets-manager";
import { readFileSync } from "node:fs";
import { Pool, type PoolConfig } from "pg";
import { z } from "zod";

dotenv.config();

const databaseSecretSchema = z.object({
    host: z.string().trim().min(1),
    port: z.coerce.number().int().min(1).max(65535),
    database: z.string().trim().min(1),
    user: z.string().trim().min(1),
    password: z.string().min(1)
});

const getSslConfig = (): PoolConfig["ssl"] => {
    if (process.env.DB_SSL !== "true") {
        return undefined;
    }

    const caPath = process.env.DB_SSL_CA_PATH;
    if (!caPath) {
        throw new Error("DB_SSL_CA_PATH is required when DB_SSL=true");
    }

    return {
        ca: readFileSync(caPath, "utf8"),
        rejectUnauthorized: true
    };
};

const getLocalPoolConfig = (): PoolConfig => {
    const port = Number(process.env.DB_PORT ?? 5432);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error("DB_PORT must be an integer between 1 and 65535");
    }

    const config: PoolConfig = {
        user: process.env.DB_USER ?? "spotify",
        host: process.env.DB_HOST ?? "localhost",
        database: process.env.DB_NAME ?? "spotify",
        password: process.env.DB_PASSWORD,
        port
    };
    const ssl = getSslConfig();
    if (ssl) {
        config.ssl = ssl;
    }

    return config;
};

const getSecretField = (
    secret: Record<string, unknown>,
    ...names: string[]
): unknown => {
    for (const name of names) {
        if (secret[name] !== undefined) {
            return secret[name];
        }
    }

    return undefined;
};

export const parseDatabaseSecret = (secretString: string): PoolConfig => {
    let value: unknown;
    try {
        value = JSON.parse(secretString);
    } catch {
        throw new Error("The database secret must contain valid JSON");
    }

    if (typeof value !== "object" || value === null || Array.isArray(value)) {
        throw new Error("The database secret must contain a JSON object");
    }

    const secret = value as Record<string, unknown>;
    const result = databaseSecretSchema.safeParse({
        host: getSecretField(secret, "DB_HOST", "host"),
        port: getSecretField(secret, "DB_PORT", "port"),
        database: getSecretField(secret, "DB_NAME", "dbname", "database"),
        user: getSecretField(secret, "DB_USER", "username", "user"),
        password: getSecretField(secret, "DB_PASSWORD", "password")
    });

    if (!result.success) {
        throw new Error(
            "The database secret must include valid DB_HOST, DB_PORT, DB_NAME, DB_USER, and DB_PASSWORD fields"
        );
    }

    const config: PoolConfig = {
        host: result.data.host,
        port: result.data.port,
        database: result.data.database,
        user: result.data.user,
        password: result.data.password
    };
    const ssl = getSslConfig();
    if (ssl) {
        config.ssl = ssl;
    }

    return config;
};

const getSecretPoolConfig = async (secretId: string): Promise<PoolConfig> => {
    const region = process.env.AWS_REGION ?? process.env.AWS_DEFAULT_REGION;
    const client = new SecretsManagerClient(region ? { region } : {});
    let secretString: string | undefined;
    try {
        const response = await client.send(
            new GetSecretValueCommand({ SecretId: secretId })
        );
        secretString = response.SecretString;
    } catch (error) {
        throw new Error(
            "Unable to retrieve the database secret from AWS Secrets Manager; verify DB_SECRET_ID, AWS_REGION, and the instance role permissions",
            { cause: error }
        );
    } finally {
        client.destroy();
    }

    if (!secretString) {
        throw new Error("The configured database secret has no SecretString");
    }

    return parseDatabaseSecret(secretString);
};

let pool: Pool | undefined;
let initialization: Promise<void> | undefined;

export const getPool = (): Pool => {
    if (!pool) {
        if (process.env.DB_SECRET_ID?.trim()) {
            throw new Error(
                "The PostgreSQL pool is not initialized; await initializeDatabase() first"
            );
        }
        pool = new Pool(getLocalPoolConfig());
    }

    return pool;
};

export const initializeDatabase = (): Promise<void> => {
    initialization ??= (async () => {
        const secretId = process.env.DB_SECRET_ID?.trim();
        if (process.env.NODE_ENV === "production" && !secretId) {
            throw new Error("DB_SECRET_ID is required in production");
        }

        const config = secretId
            ? await getSecretPoolConfig(secretId)
            : getLocalPoolConfig();
        const candidatePool = new Pool(config);

        try {
            await candidatePool.query("SELECT 1");
            pool = candidatePool;
        } catch (error) {
            try {
                await candidatePool.end();
            } catch (closeError) {
                throw new AggregateError(
                    [error, closeError],
                    "PostgreSQL connection failed and the pool could not be closed"
                );
            }
            throw error;
        }
    })();

    return initialization;
};

export const closeDatabase = async (): Promise<void> => {
    const initializedPool = pool;
    pool = undefined;
    initialization = undefined;
    await initializedPool?.end();
};
