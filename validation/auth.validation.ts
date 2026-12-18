import { z } from "zod";

const passwordSchema = z.string()
    .min(12, "Password must be at least 12 characters")
    .max(72, "Password must be at most 72 characters")
    .refine((password) => Buffer.byteLength(password, "utf8") <= 72, {
        message: "Password must be at most 72 bytes"
    });

export const registerSchema = z.object({
    displayName: z.string()
        .trim()
        .min(1, "Display name is required")
        .max(80, "Display name cannot exceed 80 characters"),
    email: z.email().max(254).transform((email) => email.toLowerCase()),
    password: passwordSchema
}).strict();

export const loginSchema = z.object({
    email: z.email().max(254).transform((email) => email.toLowerCase()),
    password: z.string()
        .min(1, "Password is required")
        .max(72)
        .refine((password) => Buffer.byteLength(password, "utf8") <= 72, {
            message: "Password must be at most 72 bytes"
        })
}).strict();
