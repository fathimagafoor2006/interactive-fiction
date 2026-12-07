import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../server.js";

describe("Choices API", () => {
    it("should create a new choice", async () => {
        const story = await request(app)
            .post("/api/stories")
            .send({ title: "Choice Test Story" });

        const scene1 = await request(app)
            .post(`/api/stories/${story.body.id}/scenes`)
            .send({
                title: "Forest",
                body: "You enter a forest.",
            });

        const scene2 = await request(app)
            .post(`/api/stories/${story.body.id}/scenes`)
            .send({
                title: "Cave",
                body: "You enter a cave.",
            });

        const response = await request(app)
            .post(`/api/scenes/${scene1.body.id}/choices`)
            .send({
                text: "Enter the cave",
                toSceneId: scene2.body.id,
            });

        expect(response.status).toBe(201);
        expect(response.body.text).toBe("Enter the cave");
    });

    it("should reject choices connecting different stories", async () => {
        const story1 = await request(app)
            .post("/api/stories")
            .send({ title: "First Story" });

        const story2 = await request(app)
            .post("/api/stories")
            .send({ title: "Second Story" });

        const scene1 = await request(app)
            .post(`/api/stories/${story1.body.id}/scenes`)
            .send({
                title: "Forest",
                body: "A forest.",
            });

        const scene2 = await request(app)
            .post(`/api/stories/${story2.body.id}/scenes`)
            .send({
                title: "Castle",
                body: "A castle.",
            });

        const response = await request(app)
            .post(`/api/scenes/${scene1.body.id}/choices`)
            .send({
                text: "Go to castle",
                toSceneId: scene2.body.id,
            });

        expect(response.status).toBe(400);
        expect(response.body.error).toBe(
            "Both scenes must belong to the same story"
        );
    });

    it("should get choices belonging to a scene", async () => {
        const story = await request(app)
            .post("/api/stories")
            .send({ title: "Get Choices Test" });

        const scene = await request(app)
            .post(`/api/stories/${story.body.id}/scenes`)
            .send({
                title: "Forest",
                body: "A mysterious forest.",
            });

        const response = await request(app)
            .get(`/api/scenes/${scene.body.id}/choices`);

        expect(response.status).toBe(200);
        expect(Array.isArray(response.body)).toBe(true);
    });

    it("should delete a choice", async () => {
        const story = await request(app)
            .post("/api/stories")
            .send({ title: "Delete Choice Test" });

        const scene1 = await request(app)
            .post(`/api/stories/${story.body.id}/scenes`)
            .send({
                title: "Forest",
                body: "A forest.",
            });

        const scene2 = await request(app)
            .post(`/api/stories/${story.body.id}/scenes`)
            .send({
                title: "Cave",
                body: "A cave.",
            });

        const choice = await request(app)
            .post(`/api/scenes/${scene1.body.id}/choices`)
            .send({
                text: "Enter cave",
                toSceneId: scene2.body.id,
            });

        const response = await request(app)
            .delete(`/api/choices/${choice.body.id}`);

        expect(response.status).toBe(204);
    });
});