
const request = require("supertest");
const { app } = require("../server");

describe("Events API", () => {
    test("should reject event creation without login", async () => {
        const response = await request(app)
            .post("/api/events")
            .send({});

        expect(response.status).toBe(401);
        expect(response.body.message).toBe("Access denied. Please login.");
    });
});
