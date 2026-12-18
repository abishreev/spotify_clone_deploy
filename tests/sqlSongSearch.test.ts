import request from "supertest";
import app from "../app";
import { getPool } from "../config/db";

describe("SQL song search route", () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    test("searches by title and artist using parameterized SQL", async () => {
        const song = {
            id: 1,
            title: "Sun",
            artist: "Sunny",
            album: null,
            duration: null,
            genre: null
        };
        const query = jest.spyOn(getPool(), "query")
            .mockResolvedValueOnce({ rows: [song] } as never);

        const response = await request(app)
            .get("/api/songs")
            .query({ title: "sun", artist: "sunny" });

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.data).toEqual([song]);
        expect(query).toHaveBeenCalledWith(
            expect.stringContaining("title ILIKE $1"),
            ["%sun%", "%sunny%"]
        );
    });
});
