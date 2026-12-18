// controll http request, businesss logic and repo handling of db queries 


import * as songRepository from "../repositories/song.repository";
import type { SongSearchFilters } from "../repositories/song.repository";
import type { SongWriteInput } from "../types/song";

export const createSong = async (song: SongWriteInput) => {
    if (!song.title || !song.artist) {
        throw new Error("Title and artist are required");
    }

    return songRepository.createSong(song);
};

export const updateSong = async (
    id: number,
    songInput: SongWriteInput
) => {
    if (!Number.isInteger(id) || id <= 0) {
        throw new Error("Invalid song ID");
    }

    if (!songInput.title || !songInput.artist) {
        throw new Error("Title and artist are required");
    }

    const song = await songRepository.updateSong(id, songInput);

    if (!song) {
        throw new Error("Song not found");
    }

    // update when so not found edge case
    return song;
};
export const getAllSongs = async () => {
    return await songRepository.getAllSongs();
};

export const searchSongs = async (filters: SongSearchFilters) => {
    return await songRepository.searchSongs(filters);
};

export const deleteSongByTitleAndArtist = async (
    title: string,
    artist: string
) => {
    const song = await songRepository.deleteSongByTitleAndArtist(title, artist);
    if (!song) {
        throw new Error("Song not found");
    }

    return song;
};