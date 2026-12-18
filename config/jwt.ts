import {
    GetSecretValueCommand,
    SecretsManagerClient
} from "@aws-sdk/client-secrets-manager";
import jwt from "jsonwebtoken";
import type { UserRole } from "../types/auth";

let resolvedJwtSecret: string | undefined;

export const parseJwtSecret = (secretString: string): string => {
    let value: unknown = secretString;
    try {
        value = JSON.parse(secretString);
    } catch {
        // Plain-text Secrets Manager values are also supported.
    }

    if (typeof value === "object" && value !== null && !Array.isArray(value)) {
        const secret = value as Record<string, unknown>;
        value = secret.JWT_SECRET ?? secret.jwtSecret;
    }

    if (typeof value !== "string" || value.length < 32) {
        throw new Error(
            "The JWT secret must be a string of at least 32 characters"
        );
    }

    return value;
};

export const initializeJwtSecret = async (): Promise<void> => {
    const secretId = process.env.JWT_SECRET_ID?.trim();
    if (!secretId) {
        if (process.env.NODE_ENV === "production") {
            throw new Error("JWT_SECRET_ID is required in production");
        }
        getJwtSecret();
        return;
    }

    const region = process.env.AWS_REGION ?? process.env.AWS_DEFAULT_REGION;
    const client = new SecretsManagerClient(region ? { region } : {});
    try {
        const response = await client.send(
            new GetSecretValueCommand({ SecretId: secretId })
        );
        if (!response.SecretString) {
            throw new Error("The configured JWT secret has no SecretString");
        }

        resolvedJwtSecret = parseJwtSecret(response.SecretString);
    } catch (error) {
        if (
            error instanceof Error &&
            (error.message === "The configured JWT secret has no SecretString" ||
                error.message.startsWith("The JWT secret"))
        ) {
            throw error;
        }

        throw new Error(
            "Unable to retrieve the JWT secret from AWS Secrets Manager; verify JWT_SECRET_ID, AWS_REGION, and the instance role permissions",
            { cause: error }
        );
    } finally {
        client.destroy();
    }
};

export const getJwtSecret = (): string => {
    const secret = resolvedJwtSecret ?? process.env.JWT_SECRET;
    if (!secret || secret.length < 32) {
        throw new Error("JWT_SECRET must be set to a value of at least 32 characters");
    }

    return secret;
};

export const createAccessToken = (userId: string, role: UserRole): string =>
    jwt.sign(
        { role },
        getJwtSecret(),
        {
            algorithm: "HS256",
            expiresIn: "1h",
            subject: userId
        }
    );

//- jwt.sign() – Creates a JWT token.
//jwt.verify() – Verifies a JWT token.