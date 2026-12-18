import { updateSong } from "../services/song.service";
import * as songRepository from "../repositories/song.repository";

afterEach(() => {
    jest.restoreAllMocks();
});

test("rejects an invalid PostgreSQL song ID before querying the repository", async () => {
    const updateSpy = jest.spyOn(songRepository, "updateSong");

    await expect(updateSong(0, {
        title: "Test song",
        artist: "Test artist"
    })).rejects.toThrow("Invalid song ID");

    expect(updateSpy).not.toHaveBeenCalled();
});
