import jwt from "jsonwebtoken";
import request from "supertest";
import app from "../app";

const jwtSecret = "test-jwt-secret-with-at-least-thirty-two-characters";
process.env.JWT_SECRET = jwtSecret;

const tokenFor = (role: "user" | "admin") =>
    jwt.sign({ role }, jwtSecret, {
        algorithm: "HS256",
        expiresIn: "1h",
        subject: "507f1f77bcf86cd799439011"
    });

test("rejects protected write requests without a token", async () => {
    const responses = await Promise.all([
        request(app).post("/api/songs").send({}),
        request(app).put("/api/songs/1").send({}),
        request(app).delete("/api/songs").query({ title: "Sun", artist: "Sunny" }),
        request(app).post("/api/playlists").send({}),
        request(app).get("/api/playlists")
    ]);

    expect(responses.map((response) => response.status)).toEqual(
        Array(5).fill(401)
    );
});

test("authenticated users cannot change catalog songs", async () => {
    const response = await request(app)
        .post("/api/songs")
        .set("Authorization", `Bearer ${tokenFor("user")}`)
        .send({});

    expect(response.status).toBe(403);
    expect(response.body.message).toContain("permission");
});

test("admin requests reach validation for catalog changes", async () => {
    const response = await request(app)
        .post("/api/songs")
        .set("Authorization", `Bearer ${tokenFor("admin")}`)
        .send({});

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Validation failed");
});

test("rejects invalid bearer tokens", async () => {
    const response = await request(app)
        .get("/api/auth/me")
        .set("Authorization", "Bearer invalid-token");

    expect(response.status).toBe(401);
});

test("registration cannot assign an admin role", async () => {
    const response = await request(app)
        .post("/api/auth/register")
        .send({
            displayName: "Example Admin",
            email: "admin@example.com",
            password: "a-secure-password",
            role: "admin"
        });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Validation failed");
});
