export interface SongWriteInput {
    title: string;
    artist: string;
    album?: string | null;
    duration?: number | null;
    genre?: string | null;
}
