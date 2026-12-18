import { createSongSchema } from "../validation/song.validation";

test("validates Song string lengths and duration limits", () => {
    expect(createSongSchema.safeParse({
        title: "x".repeat(201),
        artist: "Test artist"
    }).success).toBe(false);

    expect(createSongSchema.safeParse({
        title: "Test song",
        artist: "Test artist",
        duration: 86401
    }).success).toBe(false);

    expect(createSongSchema.safeParse({
        title: "Test song",
        artist: "Test artist",
        album: "Test album",
        duration: 180,
        genre: "Rock"
    }).success).toBe(true);
});

test("rejects unknown Song fields", () => {
    expect(createSongSchema.safeParse({
        title: "Test song",
        artist: "Test artist",
        unknownField: true
    }).success).toBe(false);
});
