import type { NextFunction, Request, Response } from "express";
import { sendError, sendSuccess } from "../utils/response.utils";
import { loginUser, registerUser } from "../services/auth.service";

export const register = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const result = await registerUser(req.body);
        sendSuccess(res, {
            statusCode: 201,
            message: "Account created successfully",
            data: result
        });
    } catch (error) {
        next(error);
    }
};

export const login = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const result = await loginUser(req.body);
        sendSuccess(res, {
            statusCode: 200,
            message: "Login successful",
            data: result
        });
    } catch (error) {
        next(error);
    }
};

export const currentUser = (
    req: Request,
    res: Response
): void => {
    const user = req.user;
    if (!user) {
        sendError(res, {
            statusCode: 401,
            message: "Authentication required"
        });
        return;
    }

    sendSuccess(res, {
        statusCode: 200,
        message: "Authenticated user",
        data: user
    });
};


//Receives requests and sends responses.