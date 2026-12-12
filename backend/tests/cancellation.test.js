
const request = require("supertest");
const { app } = require("../server");

describe("Booking Cancellation API", () => {
    test("should reject cancellation without login", async () => {
        const response = await request(app)
            .delete("/api/bookings/1");

        expect(response.status).toBe(401);
        expect(response.body.message).toBe("Access denied. Please login.");
    });
});
