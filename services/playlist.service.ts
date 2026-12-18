import { getPool } from "../config/db";
import type { PoolClient } from "pg";
import type { Playlist } from "../models/Playlist";

type Queryable = Pick<PoolClient, "query">;

export class PlaylistServiceError extends Error {
    constructor(
        message: string,
        public readonly statusCode: number
    ) {
        super(message);
        this.name = "PlaylistServiceError";
    }
}

const validateId = (id: unknown, label: string): number => {
    const parsedId = typeof id === "number"
        ? id
        : typeof id === "string" && /^\d+$/.test(id)
            ? Number(id)
            : NaN;

    if (!Number.isSafeInteger(parsedId) || parsedId <= 0) {
        throw new PlaylistServiceError(`Invalid ${label} ID`, 400);
    }

    return parsedId;
};

const playlistSelect = `
    SELECT p.id,
           p.name,
           p.owner_id AS "ownerId",
           p.created_at AS "createdAt",
           p.updated_at AS "updatedAt",
           COALESCE(
               json_agg(
                   json_build_object(
                       'id', s.id,
                       'title', s.title,
                       'artist', s.artist,
                       'album', s.album,
                       'duration', s.duration,
                       'genre', s.genre
                   )
                   ORDER BY ps.position, s.id
               ) FILTER (WHERE s.id IS NOT NULL),
               '[]'::json
           ) AS songs
    FROM playlists p
    LEFT JOIN playlist_songs ps ON ps.playlist_id = p.id
    LEFT JOIN songs s ON s.id = ps.song_id`;

const findPlaylist = async (
    client: Queryable,
    playlistId: number,
    ownerId: string
): Promise<Playlist | null> => {
    const result = await client.query<Playlist>(
        `${playlistSelect}
         WHERE p.id = $1 AND p.owner_id = $2
         GROUP BY p.id`,
        [playlistId, ownerId]
    );

    return result.rows[0] ?? null;
};

const withTransaction = async <T>(
    operation: (client: PoolClient) => Promise<T>
): Promise<T> => {
    const client = await getPool().connect();
    try {
        await client.query("BEGIN");
        const result = await operation(client);
        await client.query("COMMIT");
        return result;
    } catch (error) {
        try {
            await client.query("ROLLBACK");
        } catch (rollbackError) {
            throw new AggregateError(
                [error, rollbackError],
                "Playlist transaction and rollback both failed"
            );
        }
        throw error;
    } finally {
        client.release();
    }
};

const lockOwnedPlaylist = async (
    client: PoolClient,
    playlistId: number,
    ownerId: string
): Promise<void> => {
    const result = await client.query(
        `SELECT id
         FROM playlists
         WHERE id = $1 AND owner_id = $2
         FOR UPDATE`,
        [playlistId, ownerId]
    );

    if (result.rowCount === 0) {
        throw new PlaylistServiceError("Playlist not found", 404);
    }
};

export const getPlaylists = async (ownerId: string): Promise<Playlist[]> => {
    const result = await getPool().query<Playlist>(
        `${playlistSelect}
         WHERE p.owner_id = $1
         GROUP BY p.id
         ORDER BY p.id`,
        [ownerId]
    );

    return result.rows;
};

export const getPlaylist = async (
    playlistId: unknown,
    ownerId: string
): Promise<Playlist> => {
    const id = validateId(playlistId, "playlist");
    const playlist = await findPlaylist(getPool(), id, ownerId);
    if (!playlist) {
        throw new PlaylistServiceError("Playlist not found", 404);
    }

    return playlist;
};

export const createPlaylist = async (
    name: string,
    ownerId: string
): Promise<Playlist> => {
    const result = await getPool().query<Omit<Playlist, "songs">>(
        `INSERT INTO playlists (name, owner_id)
         VALUES ($1, $2)
         RETURNING id,
                   name,
                   owner_id AS "ownerId",
                   created_at AS "createdAt",
                   updated_at AS "updatedAt"`,
        [name, ownerId]
    );
    const playlist = result.rows[0];
    if (!playlist) {
        throw new Error("Playlist creation did not return the created playlist");
    }

    return { ...playlist, songs: [] };
};

export const updatePlaylist = async (
    playlistId: unknown,
    name: string,
    ownerId: string
): Promise<Playlist> => {
    const id = validateId(playlistId, "playlist");
    const result = await getPool().query(
        `UPDATE playlists
         SET name = $1, updated_at = now()
         WHERE id = $2 AND owner_id = $3
         RETURNING id`,
        [name, id, ownerId]
    );

    if (result.rowCount === 0) {
        throw new PlaylistServiceError("Playlist not found", 404);
    }

    return getPlaylist(id, ownerId);
};

export const deletePlaylist = async (
    playlistId: unknown,
    ownerId: string
): Promise<Playlist> => {
    const id = validateId(playlistId, "playlist");

    return withTransaction(async (client) => {
        await lockOwnedPlaylist(client, id, ownerId);
        const playlist = await findPlaylist(client, id, ownerId);
        if (!playlist) {
            throw new PlaylistServiceError("Playlist not found", 404);
        }

        await client.query(
            "DELETE FROM playlists WHERE id = $1 AND owner_id = $2",
            [id, ownerId]
        );
        return playlist;
    });
};

export const addSongToPlaylist = async (
    playlistId: unknown,
    songId: unknown,
    ownerId: string
): Promise<Playlist> => {
    const id = validateId(playlistId, "playlist");
    const validSongId = validateId(songId, "song");

    return withTransaction(async (client) => {
        await lockOwnedPlaylist(client, id, ownerId);
        const songExists = await client.query(
            "SELECT id FROM songs WHERE id = $1",
            [validSongId]
        );
        if (songExists.rowCount === 0) {
            throw new PlaylistServiceError("Song not found", 404);
        }

        await client.query(
            `INSERT INTO playlist_songs (playlist_id, song_id, position)
             VALUES (
                 $1,
                 $2,
                 COALESCE(
                     (SELECT MAX(position) + 1
                      FROM playlist_songs
                      WHERE playlist_id = $1),
                     0
                 )
             )
             ON CONFLICT (playlist_id, song_id) DO NOTHING`,
            [id, validSongId]
        );

        const playlist = await findPlaylist(client, id, ownerId);
        if (!playlist) {
            throw new PlaylistServiceError("Playlist not found", 404);
        }
        return playlist;
    });
};

export const removeSongFromPlaylist = async (
    playlistId: unknown,
    songId: unknown,
    ownerId: string
): Promise<Playlist> => {
    const id = validateId(playlistId, "playlist");
    const validSongId = validateId(songId, "song");

    return withTransaction(async (client) => {
        await lockOwnedPlaylist(client, id, ownerId);
        await client.query(
            `DELETE FROM playlist_songs
             WHERE playlist_id = $1 AND song_id = $2`,
            [id, validSongId]
        );

        const playlist = await findPlaylist(client, id, ownerId);
        if (!playlist) {
            throw new PlaylistServiceError("Playlist not found", 404);
        }
        return playlist;
    });
};
