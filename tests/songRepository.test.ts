import { getPool } from "../config/db";
import {
    deleteSongByTitleAndArtist,
    searchSongs
} from "../repositories/song.repository";

afterEach(() => {
    jest.restoreAllMocks();
});

test("search treats SQL wildcard characters as literal text", async () => {
    const querySpy = jest.spyOn(getPool(), "query").mockResolvedValue({
        rows: []
    } as never);

    await searchSongs({ title: "100%_rock\\", artist: "Sunny" });

    expect(querySpy).toHaveBeenCalledWith(
        expect.stringContaining("title ILIKE $1 ESCAPE"),
        ["%100\\%\\_rock\\\\%", "%Sunny%"]
    );
});

test("deletes one exact title and artist match with parameterized SQL", async () => {
    const song = {
        id: 3,
        title: "Sun",
        artist: "Sunny",
        album: null,
        duration: null,
        genre: null
    };
    const querySpy = jest.spyOn(getPool(), "query").mockResolvedValue({
        rows: [song]
    } as never);

    await expect(deleteSongByTitleAndArtist("Sun", "Sunny")).resolves.toEqual(song);
    expect(querySpy).toHaveBeenCalledWith(
        expect.stringContaining("WHERE title = $1 AND artist = $2"),
        ["Sun", "Sunny"]
    );
});
