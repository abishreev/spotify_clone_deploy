import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { getPool } from "../config/db";
import { loginUser, registerUser } from "../services/auth.service";

const jwtSecret = "test-jwt-secret-with-at-least-thirty-two-characters";
process.env.JWT_SECRET = jwtSecret;

afterEach(() => {
    jest.restoreAllMocks();
});

test("registers an account in PostgreSQL with the regular-user role", async () => {
    const querySpy = jest.spyOn(getPool(), "query").mockResolvedValue({
        rows: [{
            id: "507f1f77bcf86cd799439011",
            displayName: "Example User",
            email: "user@example.com",
            role: "user"
        }]
    } as never);

    const result = await registerUser({
        displayName: "Example User",
        email: "user@example.com",
        password: "a-secure-password"
    });

    expect(querySpy).toHaveBeenCalledWith(
        expect.stringContaining("INSERT INTO users"),
        [
            expect.stringMatching(/^[0-9a-f]{24}$/),
            "Example User",
            "user@example.com",
            expect.any(String)
        ]
    );
    expect(result.user.role).toBe("user");
    expect(jwt.verify(result.token, jwtSecret)).toMatchObject({ role: "user" });
});

test("authenticates against PostgreSQL and returns the stored role", async () => {
    const passwordHash = await bcrypt.hash("a-secure-password", 4);
    jest.spyOn(getPool(), "query").mockResolvedValue({
        rows: [{
            id: "507f1f77bcf86cd799439011",
            displayName: "Example Admin",
            email: "admin@example.com",
            role: "admin",
            passwordHash
        }]
    } as never);

    const result = await loginUser({
        email: "admin@example.com",
        password: "a-secure-password"
    });

    expect(result.user.role).toBe("admin");
    expect(jwt.verify(result.token, jwtSecret)).toMatchObject({ role: "admin" });
});
