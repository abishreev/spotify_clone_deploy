
import { z } from "zod";

// Schema for creating a song
export const createSongSchema = z.object({
    title: z.string()
        .trim()
        .min(1, "Title is required")
        .max(200, "Title cannot exceed 200 characters"),

    artist: z.string()
        .trim()
        .min(1, "Artist is required")
        .max(150, "Artist cannot exceed 150 characters"),

    album: z.string()
        .trim()
        .max(200, "Album cannot exceed 200 characters")
        .nullable()
        .optional(),

    duration: z.number()
        .int("Duration must be an integer")
        .positive("Duration must be greater than zero")
        .max(86400, "Duration cannot exceed 24 hours")
        .nullable()
        .optional(),

    genre: z.string()
        .trim()
        .max(100, "Genre cannot exceed 100 characters")
        .nullable()
        .optional()
}).strict();

// Schema for updating a song
export const updateSongSchema = createSongSchema;

export const searchSongQuerySchema = z.object({
    title: z.string().trim().min(1, "Title search cannot be empty").optional(),
    artist: z.string().trim().min(1, "Artist search cannot be empty").optional(),
    album: z.string().trim().min(1, "Album search cannot be empty").optional()
}).strict();

export const songDeleteQuerySchema = z.object({
    title: z.string().trim().min(1, "Title is required"),
    artist: z.string().trim().min(1, "Artist is required")
}).strict();

// This validation ensures that when creating or updating a song, the title and artist fields are required and must be non-empty strings. The album, duration, and genre fields are optional and can be null. The duration field must be a positive integer if provided.
// tested with postman 
