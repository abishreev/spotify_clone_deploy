import type { Response } from "express";

export type ApiErrorDetail = {
    field: string;
    message: string;
};

export interface SuccessResponseOptions<T> {
    statusCode: number;
    message: string;
    data?: T;
}

export interface ErrorResponseOptions {
    statusCode: number;
    message: string;
    errors?: ApiErrorDetail[];
}

export const sendSuccess = <T>(
    res: Response,
    options: SuccessResponseOptions<T>
) => {
    const { statusCode, message, data } = options;
    const body = data === undefined
        ? { success: true, message }
        : { success: true, message, data };

    return res.status(statusCode).json(body);
};

export const sendError = (
    res: Response,
    options: ErrorResponseOptions
) => {
    const { statusCode, message, errors } = options;
    return res.status(statusCode).json({
        success: false,
        message,
        ...(errors ? { errors } : {})
    });
};

export const sendRedirect = (
    res: Response,
    statusCode: 301 | 302 | 303 | 307 | 308,
    location: string
) => res.redirect(statusCode, location);



// this will provide a centralized file for all the response
//2xx, 3xx, 4xx,5xx