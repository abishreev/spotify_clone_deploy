import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { getJwtSecret } from "../config/jwt";
import type { UserRole } from "../types/auth";
import { sendError } from "../utils/response.utils";

export interface AuthenticatedUser {
    id: string;
    role: UserRole;
}

declare global {
    namespace Express {
        interface Request {
            user?: AuthenticatedUser;
        }
    }
}

const isUserRole = (role: unknown): role is UserRole =>
    role === "user" || role === "admin";

export const requireAuth = (
    req: Request,
    res: Response,
    next: NextFunction
): void => {
    const authorization = req.get("authorization");
    const token = authorization?.match(/^Bearer\s+([^\s]+)$/i)?.[1];

    if (!token) {
        sendError(res, {
            statusCode: 401,
            message: "Authentication required"
        });
        return;
    }

    try {
        const payload = jwt.verify(token, getJwtSecret(), {
            algorithms: ["HS256"]
        });

        if (
            typeof payload === "string" ||
            typeof payload.sub !== "string" ||
            !isUserRole(payload.role)
        ) {
            sendError(res, {
                statusCode: 401,
                message: "Invalid or expired token"
            });
            return;
        }

        req.user = { id: payload.sub, role: payload.role };
        next();
    } catch (error) {
        if (error instanceof jwt.JsonWebTokenError) {
            sendError(res, {
                statusCode: 401,
                message: "Invalid or expired token"
            });
            return;
        }

        next(error);
    }
};

export const requireRole = (role: UserRole) => (
    req: Request,
    res: Response,
    next: NextFunction
): void => {
    if (!req.user) {
        sendError(res, {
            statusCode: 401,
            message: "Authentication required"
        });
        return;
    }

    if (req.user.role !== role) {
        sendError(res, {
            statusCode: 403,
            message: "You do not have permission to perform this action"
        });
        return;
    }

    next();
};
//Verifies JWT tokens.
