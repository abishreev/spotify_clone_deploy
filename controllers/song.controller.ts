
import type { Request, Response, NextFunction } from "express";
import * as songService from "../services/song.service";
import { sendSuccess } from "../utils/response.utils";
import {
    searchSongQuerySchema,
    songDeleteQuerySchema
} from "../validation/song.validation";

// CREATE
export const createSong = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const song = await songService.createSong(req.body);

        sendSuccess(res, {
            statusCode: 201,
            message: "Song created successfully",
            data: song
        });
    } catch (error) {
        next(error);
    }
};

// UPDATE
export const updateSong = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            next(new Error("Invalid song ID"));
            return;
        }

        const song = await songService.updateSong(id, req.body);

        sendSuccess(res, {
            statusCode: 200,
            message: "Song updated successfully",
            data: song
        });
    } catch (error) {
        next(error);
    }
};
export const searchSong = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const hasSearchFilters = Object.keys(req.query).length > 0;
        let songs;

        if (hasSearchFilters) {
            const result = searchSongQuerySchema.safeParse(req.query);
            if (!result.success) {
                next(result.error);
                return;
            }

            songs = await songService.searchSongs(result.data);
        } else {
            songs = await songService.getAllSongs();
        }

        sendSuccess(
            res,
            {
                statusCode: 200,
                message: hasSearchFilters
                    ? "Song search completed successfully"
                    : "Songs fetched successfully",
                data: songs
            }
        );
    } catch (error) {
        next(error);
    }
};

export const deleteSong = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const result = songDeleteQuerySchema.safeParse(req.query);
        if (!result.success) {
            next(result.error);
            return;
        }

        const song = await songService.deleteSongByTitleAndArtist(
            result.data.title,
            result.data.artist
        );

        sendSuccess(res, {
            statusCode: 200,
            message: "Song deleted successfully",
            data: song
        });
    } catch (error) {
        next(error);
    }
};
// Reading request bodies and parameters
// Validating song IDs for updates
// Calling the song service
// Returning HTTP 201 for creation
// Returning HTTP 200 for updates