import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { getPool } from "../config/db";
import { createAccessToken } from "../config/jwt";
import type { UserRole } from "../types/auth";

export class AuthServiceError extends Error {
    constructor(
        message: string,
        public readonly statusCode: number
    ) {
        super(message);
        this.name = "AuthServiceError";
    }
}
export interface PublicUser {
    id: string;
    displayName: string;
    email: string;
    role: UserRole;
}

interface StoredUser extends PublicUser {
    passwordHash?: string;
}

const toPublicUser = (user: StoredUser): PublicUser => ({
    id: user.id,
    displayName: user.displayName,
    email: user.email,
    role: user.role
});

export const registerUser = async (input: {
    displayName: string;
    email: string;
    password: string;
}) => {
    const passwordHash = await bcrypt.hash(input.password, 12);

    try {
        const result = await getPool().query<StoredUser>(
            `INSERT INTO users (id, display_name, email, password_hash)
             VALUES ($1, $2, $3, $4)
             RETURNING id, display_name AS "displayName", email, role`,
            [
                randomBytes(12).toString("hex"),
                input.displayName,
                input.email,
                passwordHash
            ]
        );
        const user = result.rows[0];
        if (!user) {
            throw new Error("User registration did not return the created account");
        }

        return {
            user: toPublicUser(user),
            token: createAccessToken(user.id, user.role)
        };
    } catch (error) {
        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === "23505"
        ) {
            throw new AuthServiceError("An account with this email already exists", 409);
        }

        throw error;
    }
};

export const loginUser = async (input: {
    email: string;
    password: string;
}) => {
    const result = await getPool().query<StoredUser & { passwordHash: string }>(
        `SELECT id, display_name AS "displayName", email, role,
                password_hash AS "passwordHash"
         FROM users
         WHERE email = $1`,
        [input.email]
    );
    const user = result.rows[0];

    if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
        throw new AuthServiceError("Invalid email or password", 401);
    }

    return {
        user: toPublicUser(user),
        token: createAccessToken(user.id, user.role)
    };
};
