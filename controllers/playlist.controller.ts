import type { NextFunction, Request, Response } from "express";
import * as playlistService from "../services/playlist.service";
import { sendError, sendSuccess } from "../utils/response.utils";

const withAuthenticatedUser = (
    req: Request,
    res: Response
): string | undefined => {
    if (!req.user) {
        sendError(res, {
            statusCode: 401,
            message: "Authentication required"
        });
        return undefined;
    }

    return req.user.id;
};

export const getPlaylists = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const ownerId = withAuthenticatedUser(req, res);
        if (!ownerId) return;

        const playlists = await playlistService.getPlaylists(ownerId);
        return sendSuccess(res, {
            statusCode: 200,
            message: "Playlists fetched successfully",
            data: playlists
        });
    } catch (error) {
        next(error);
    }
};

export const getPlaylist = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const ownerId = withAuthenticatedUser(req, res);
        if (!ownerId) return;

        const playlist = await playlistService.getPlaylist(req.params.playlistId, ownerId);
        return sendSuccess(res, {
            statusCode: 200,
            message: "Playlist fetched successfully",
            data: playlist
        });
    } catch (error) {
        next(error);
    }
};

export const createPlaylist = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const ownerId = withAuthenticatedUser(req, res);
        if (!ownerId) return;

        const playlist = await playlistService.createPlaylist(req.body.name, ownerId);
        return sendSuccess(res, {
            statusCode: 201,
            message: "Playlist created successfully",
            data: playlist
        });
    } catch (error) {
        next(error);
    }
};

export const updatePlaylist = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const ownerId = withAuthenticatedUser(req, res);
        if (!ownerId) return;

        const playlist = await playlistService.updatePlaylist(
            req.params.playlistId,
            req.body.name,
            ownerId
        );
        return sendSuccess(res, {
            statusCode: 200,
            message: "Playlist updated successfully",
            data: playlist
        });
    } catch (error) {
        next(error);
    }
};

export const deletePlaylist = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const ownerId = withAuthenticatedUser(req, res);
        if (!ownerId) return;

        const playlist = await playlistService.deletePlaylist(
            req.params.playlistId,
            ownerId
        );
        return sendSuccess(res, {
            statusCode: 200,
            message: "Playlist deleted successfully",
            data: playlist
        });
    } catch (error) {
        next(error);
    }
};

export const addSongToPlaylist = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const ownerId = withAuthenticatedUser(req, res);
        if (!ownerId) return;

        const playlist = await playlistService.addSongToPlaylist(
            req.params.playlistId,
            req.params.songId,
            ownerId
        );
        return sendSuccess(res, {
            statusCode: 200,
            message: "Song added to playlist",
            data: playlist
        });
    } catch (error) {
        next(error);
    }
};

export const removeSongFromPlaylist = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const ownerId = withAuthenticatedUser(req, res);
        if (!ownerId) return;

        const playlist = await playlistService.removeSongFromPlaylist(
            req.params.playlistId,
            req.params.songId,
            ownerId
        );
        return sendSuccess(res, {
            statusCode: 200,
            message: "Song removed from playlist",
            data: playlist
        });
    } catch (error) {
        next(error);
    }
};
