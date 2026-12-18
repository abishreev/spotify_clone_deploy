
import request from "supertest";
// need to send http req to the express application 
import app from "../app";
// from app.ts 

describe("Spotify Backend API Testing", () => {
// jest fun grp the related test case
    test("GET / should return welcome message", async () => {
    // individual test 
        const response = await request(app).get("/");
        // this will send a get request to the express application and return the response object and wait for the response to be received before moving to the next line of code
        //assertions
        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe("Welcome to Spotify Backend!");
    });

    test("GET /songs should return all songs", async () => {

        const response = await request(app).get("/songs");

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe("All songs fetched successfully");
        expect(response.body.data.count).toBe(5);
        expect(response.body.data.songs).toHaveLength(5);

    });

test("GET /songs/search should return songs by artist", async () => {

    const response = await request(app)
        .get("/songs/search?artist=Ed%20Sheeran");

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);

    expect(response.body.message).toBe("Search completed successfully");

    expect(response.body.data.count).toBe(2);

    expect(response.body.data.songs).toHaveLength(2);

    expect(response.body.data.songs[0].artist).toBe("Ed Sheeran");

});


});


// jest is a js testing framework for node js- here we use for unit test 
// minimal setup no need for sep library for assertion and mocking
// .test.js or .spec.js or .test.ts or .spec.ts
//Supertest is an HTTP assertion library.