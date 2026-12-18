import { searchSongs, getSongsByArtist } from "../app";

describe("Unit Tests: Spotify Song Helpers", () => {
  // TypeScript automatically infers the Song structure here
  const mockSongs = [
    { id: 1, title: "Perfect", artist: "Ed Sheeran", album: "Divide", duration: "4:23" },
    { id: 2, title: "Shape of You", artist: "Ed Sheeran", album: "Divide", duration: "3:53" },
    { id: 3, title: "Blinding Lights", artist: "The Weeknd", album: "After Hours", duration: "3:20" },
  ];
  describe("getSongsByArtist", () => {
    test("should return matching songs for an exact artist match", () => {
      const result = getSongsByArtist(mockSongs, "Ed Sheeran");

      expect(result).toHaveLength(2);
      expect(result[0]?.title).toBe("Perfect");
      expect(result[1]?.title).toBe("Shape of You");
    });

    test("should match artist names regardless of uppercase/lowercase or extra spaces", () => {
      const result = getSongsByArtist(mockSongs, "  ed sheeran  ");

      expect(result).toHaveLength(2);
    });

    test("should return an empty array if no artist matches", () => {
      const result = getSongsByArtist(mockSongs, "Coldplay");

      expect(result).toEqual([]);
    });

    test("should return an empty array if artist query is empty or undefined", () => {
      expect(getSongsByArtist(mockSongs, "")).toEqual([]);
      expect(getSongsByArtist(mockSongs, undefined)).toEqual([]);
    });
  });

  describe("searchSongs", () => {
    test("should filter by partial title match (case-insensitive)", () => {
      const result = searchSongs(mockSongs, { title: "shape" });

      expect(result).toHaveLength(1);
      expect(result[0]?.title).toBe("Shape of You");
    });

    test("should filter by multiple fields (artist and album)", () => {
      const result = searchSongs(mockSongs, { artist: "Ed Sheeran", album: "Divide" });

      expect(result).toHaveLength(2);
    });

    test("should return all songs when filters object is empty", () => {
      const result = searchSongs(mockSongs, {});

      expect(result).toHaveLength(3);
    });
  });
});
