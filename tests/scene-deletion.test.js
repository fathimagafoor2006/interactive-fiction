import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../server.js";

describe("Scene deletion API", () => {
    it("should delete a scene that is not referenced", async () => {
        const story = await request(app)
            .post("/api/stories")
            .send({ title: "Delete Scene Test" });

        const scene = await request(app)
            .post(`/api/stories/${story.body.id}/scenes`)
            .send({
                title: "Unused Scene",
                body: "This scene can be deleted.",
            });

        const response = await request(app)
            .delete(`/api/scenes/${scene.body.id}`);

        expect(response.status).toBe(204);
        expect(response.text).toBe("");

        const scenes = await request(app)
            .get(`/api/stories/${story.body.id}/scenes`);

        expect(scenes.body).toHaveLength(0);
    });

    it("should refuse to delete a scene referenced by another choice", async () => {
        const story = await request(app)
            .post("/api/stories")
            .send({ title: "Referenced Scene Test" });

        const scene1 = await request(app)
            .post(`/api/stories/${story.body.id}/scenes`)
            .send({
                title: "Forest",
                body: "You are in a forest.",
            });

        const scene2 = await request(app)
            .post(`/api/stories/${story.body.id}/scenes`)
            .send({
                title: "Castle",
                body: "You reach a castle.",
            });

        await request(app)
            .post(`/api/scenes/${scene1.body.id}/choices`)
            .send({
                text: "Go to the castle",
                toSceneId: scene2.body.id,
            });

        const response = await request(app)
            .delete(`/api/scenes/${scene2.body.id}`);

        expect(response.status).toBe(409);
        expect(response.body.error).toBe(
            "Cannot delete this scene because other choices point to it"
        );

        const scenes = await request(app)
            .get(`/api/stories/${story.body.id}/scenes`);

        expect(scenes.body.some(
            (scene) => scene.id === scene2.body.id
        )).toBe(true);
    });

    it("should refuse to delete a scene used by a playthrough", async () => {
        const story = await request(app)
            .post("/api/stories")
            .send({ title: "Playthrough Scene Test" });

        const scene = await request(app)
            .post(`/api/stories/${story.body.id}/scenes`)
            .send({
                title: "Starting Forest",
                body: "You wake up in a forest.",
            });

        await request(app)
            .patch(`/api/stories/${story.body.id}`)
            .send({ startSceneId: scene.body.id });

        const play = await request(app)
            .post("/api/plays")
            .send({ storyId: story.body.id });

        expect(play.status).toBe(201);

        const response = await request(app)
            .delete(`/api/scenes/${scene.body.id}`);

        expect(response.status).toBe(409);
        expect(response.body.error).toBe(
            "Cannot delete this scene because it is used by a playthrough"
        );
    });
});