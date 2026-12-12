
const request = require("supertest");
const { app } = require("../server");

describe("User Registration API", () => {
    test("should reject registration when required fields are missing", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({});

        expect(response.status).toBe(400);
      expect(response.body.message).toBe("All fields are required");
    });
});
