import { z } from "zod";

export const createPlaylistSchema = z.object({
    name: z.string()
        .trim()
        .min(1, "Playlist name is required")
        .max(100, "Playlist name cannot exceed 100 characters")
}).strict();

export const updatePlaylistSchema = createPlaylistSchema;
