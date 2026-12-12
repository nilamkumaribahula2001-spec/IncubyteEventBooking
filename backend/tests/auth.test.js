
const request = require("supertest");
const { app } = require("../server");

describe("Authentication API", () => {
    test("should return an error when login credentials are missing", async () => {
        const response = await request(app)
            .post("/api/auth/login")
            .send({});

        expect(response.status).toBe(400);
        expect(response.body.message).toBe("Email and password are required");
    });
});
