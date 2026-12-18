import type { Song } from "./Song";

export interface Playlist {
    id: number;
    name: string;
    ownerId: string;
    songs: Song[];
    createdAt: Date;
    updatedAt: Date;
}

//Playlist model and its database structure