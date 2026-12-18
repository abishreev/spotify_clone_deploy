
import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { sendError } from "../utils/response.utils";

export const errorHandler = (
    err: Error,
    req: Request,
    res: Response,
    next: NextFunction
) => {
    if (err instanceof ZodError) {
        return sendError(
            res,
            {
                statusCode: 400,
                message: "Validation failed",
                errors: err.issues.map((issue) => ({
                    field: issue.path.join("."),
                    message: issue.message
                }))
            }
        );
    }

    const statusCode =
        "statusCode" in err &&
        typeof err.statusCode === "number" &&
        err.statusCode >= 400 &&
        err.statusCode < 600
            ? err.statusCode
            : err.message === "Song not found"
                ? 404
                : err.message === "Invalid song ID" ||
                    err.message === "Title and artist are required" ||
                    err.message ===
                        "At least one search parameter (title, artist, album) is required"
                    ? 400
                    : 500;

    if (statusCode >= 500) {
        console.error(err);
    }

    return sendError(
        res,
        {
            statusCode,
            message: statusCode >= 500 ? "Internal server error" : err.message
        }
    );
};
