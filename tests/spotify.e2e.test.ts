import request from "supertest";
import app from "../app";

describe("Spotify E2E Testing", () => {

  test("Complete song fetching flow", async () => {

    const response = await request(app)
      .get("/songs");

    expect(response.status).toBe(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data).toHaveProperty("songs");

    expect(response.body.data.songs).toBeInstanceOf(Array);

    expect(response.body.data.count).toBe(
      response.body.data.songs.length
    );

  });
  // check with artist query parameter

  test("Complete song search flow", async () => {

    const response = await request(app)
      .get("/songs/search")
      .query({ artist: "Taylor Swift" });

    expect(response.status).toBe(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data).toHaveProperty("songs");

    response.body.data.songs.forEach((song: any) => {
      expect(song.artist.toLowerCase())
        .toContain("taylor swift");
    });

  });
  // check for non existing data 
test("Search for a nonexistent artist", async () => {
    const response = await request(app)
        .get("/songs/search")
        .query({ artist: "UnknownArtist123" });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.songs).toEqual([]);
});
//missing artitst query parameter

test("Search without any parameters", async () => {
    const response = await request(app)
        .get("/songs/search");

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toContain("required");
});

test("Search with empty artist parameter", async () => {
    const response = await request(app)
        .get("/songs/search")
        .query({ artist: "" });

    expect(response.status).toBe(400);
});

test("Search with spaces only", async () => {
    const response = await request(app)
        .get("/songs/search")
        .query({ artist: "   " });

    expect(response.status).toBe(400);
});

test("Search should be case-insensitive", async () => {

    const response1 = await request(app)
        .get("/songs/search")
        .query({ artist: "taylor" });

    const response2 = await request(app)
        .get("/songs/search")
        .query({ artist: "TAYLOR" });

    expect(response1.status).toBe(200);
    expect(response2.status).toBe(200);

    expect(response1.body.data.songs).toEqual(
        response2.body.data.songs
    );

    expect(response1.body.data.count).toBe(1);

});

test("song validation errors use the central error handler", async () => {
    const response = await request(app)
        .post("/api/songs")
        .send({ title: " ", artist: "Artist" });

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Authentication required");
});

test("song search validates query parameters", async () => {
    const response = await request(app)
        .get("/api/songs")
        .query({ title: " " });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.errors).toContainEqual({
        field: "title",
        message: "Title search cannot be empty"
    });
});

test("song deletion requires authentication", async () => {
    const response = await request(app)
        .delete("/api/songs")
        .query({ title: "Sun" });

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Authentication required");
});

});