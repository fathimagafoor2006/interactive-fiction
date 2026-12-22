import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../server.js";

describe("Stories API", () => {
    it("should return all stories", async () => {
        const response = await request(app).get("/api/stories");

        expect(response.status).toBe(200);
        expect(Array.isArray(response.body)).toBe(true);
    });

    it("should create a new story", async () => {
        const response = await request(app)
            .post("/api/stories")
            .send({
                title: "Automated Test Story",
                summary: "Created by Vitest",
            });

        expect(response.status).toBe(201);
        expect(response.body.title).toBe("Automated Test Story");
    });

    it("should reject a story without a title", async () => {
        const response = await request(app)
            .post("/api/stories")
            .send({
                summary: "This story has no title",
            });

        expect(response.status).toBe(400);
        expect(response.body.error).toBe("Title is required");
    });

    it("should return 404 for a story that does not exist", async () => {
        const response = await request(app).get("/api/stories/999999");

        expect(response.status).toBe(404);
        expect(response.body.error).toBe("Story not found");
    });

    it("should update a story", async () => {
        const created = await request(app)
            .post("/api/stories")
            .send({
                title: "Story Before Update",
                summary: "Testing updates",
            });

        const storyId = created.body.id;

        const response = await request(app)
            .patch(`/api/stories/${storyId}`)
            .send({
                title: "Story After Update",
            });

        expect(response.status).toBe(200);
        expect(response.body.title).toBe("Story After Update");
    });
    it("should return a limited number of stories per page", async () => {
        const response = await request(app)
            .get("/api/stories?page=1&perPage=2");

        expect(response.status).toBe(200);
        expect(Array.isArray(response.body)).toBe(true);
        expect(response.body.length).toBeLessThanOrEqual(2);
    });

    it("should return the second page of stories", async () => {
        const response = await request(app)
            .get("/api/stories?page=2&perPage=2");

        expect(response.status).toBe(200);
        expect(Array.isArray(response.body)).toBe(true);
        expect(response.body.length).toBeLessThanOrEqual(2);
    });

    it("should reject perPage values greater than 100", async () => {
        const response = await request(app)
            .get("/api/stories?page=1&perPage=101");

        expect(response.status).toBe(400);
        expect(response.body.error).toContain("Invalid pagination parameters");
    });
});