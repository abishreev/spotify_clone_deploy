import { getPool } from "../config/db";
import {
    getPlaylist,
    getPlaylists
} from "../services/playlist.service";

afterEach(() => {
    jest.restoreAllMocks();
});

test("rejects invalid PostgreSQL playlist IDs before querying", async () => {
    const querySpy = jest.spyOn(getPool(), "query");

    await expect(getPlaylist("not-a-number", "507f1f77bcf86cd799439011"))
        .rejects.toMatchObject({
            statusCode: 400,
            message: "Invalid playlist ID"
        });

    expect(querySpy).not.toHaveBeenCalled();
});

test("playlist reads are scoped to the authenticated owner", async () => {
    const ownerId = "507f1f77bcf86cd799439011";
    const querySpy = jest.spyOn(getPool(), "query").mockResolvedValue({
        rows: []
    } as never);

    await expect(getPlaylist("12", ownerId)).rejects.toMatchObject({
        statusCode: 404,
        message: "Playlist not found"
    });

    expect(querySpy).toHaveBeenCalledWith(
        expect.stringContaining("WHERE p.id = $1 AND p.owner_id = $2"),
        [12, ownerId]
    );
});

test("playlist listing is filtered by owner and returns the PostgreSQL rows", async () => {
    const ownerId = "507f1f77bcf86cd799439011";
    const playlists = [{
        id: 2,
        name: "Favorites",
        ownerId,
        songs: []
    }];
    const querySpy = jest.spyOn(getPool(), "query").mockResolvedValue({
        rows: playlists
    } as never);

    await expect(getPlaylists(ownerId)).resolves.toEqual(playlists);
    expect(querySpy).toHaveBeenCalledWith(
        expect.stringContaining("WHERE p.owner_id = $1"),
        [ownerId]
    );
});
