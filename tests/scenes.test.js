import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../server.js";

describe("Scenes API", () => {
    it("should create a new scene", async () => {
        const story = await request(app)
            .post("/api/stories")
            .send({
                title: "Scene Test Story",
                summary: "Testing scenes",
            });

        const response = await request(app)
            .post(`/api/stories/${story.body.id}/scenes`)
            .send({
                title: "Test Forest",
                body: "You enter a mysterious forest.",
                isEnding: false,
            });

        expect(response.status).toBe(201);
        expect(response.body.title).toBe("Test Forest");
    });

    it("should reject a scene without a title or body", async () => {
        const story = await request(app)
            .post("/api/stories")
            .send({
                title: "Invalid Scene Test",
            });

        const response = await request(app)
            .post(`/api/stories/${story.body.id}/scenes`)
            .send({
                title: "Incomplete Scene",
            });

        expect(response.status).toBe(400);
        expect(response.body.error).toBe("Title and body are required");
    });

    it("should get scenes belonging to a story", async () => {
        const story = await request(app)
            .post("/api/stories")
            .send({
                title: "Get Scenes Test",
            });

        const response = await request(app)
            .get(`/api/stories/${story.body.id}/scenes`);

        expect(response.status).toBe(200);
        expect(Array.isArray(response.body)).toBe(true);
    });

    it("should update a scene", async () => {
        const story = await request(app)
            .post("/api/stories")
            .send({
                title: "Update Scene Test",
            });

        const scene = await request(app)
            .post(`/api/stories/${story.body.id}/scenes`)
            .send({
                title: "Old Scene",
                body: "Old description",
            });

        const response = await request(app)
            .patch(`/api/scenes/${scene.body.id}`)
            .send({
                title: "Updated Scene",
            });

        expect(response.status).toBe(200);
        expect(response.body.title).toBe("Updated Scene");
    });
});