
const request = require("supertest");
const { app } = require("../server");

describe("Bookings API", () => {
    test("should reject booking without login", async () => {
        const response = await request(app)
            .post("/api/bookings")
            .send({
                event_id: 1,
                tickets: 2
            });

        expect(response.status).toBe(401);
        expect(response.body.message).toBe("Access denied. Please login.");
    });

    test("should reject booking history without login", async () => {
        const response = await request(app)
            .get("/api/bookings/my");

        expect(response.status).toBe(401);
    });
});
