import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../server.js";

describe("Playthrough API", () => {
    it("should start a new playthrough", async () => {
        const story = await request(app)
            .post("/api/stories")
            .send({ title: "Play Test Story" });

        const scene = await request(app)
            .post(`/api/stories/${story.body.id}/scenes`)
            .send({
                title: "Starting Forest",
                body: "You wake up in a forest.",
            });

        await request(app)
            .patch(`/api/stories/${story.body.id}`)
            .send({ startSceneId: scene.body.id });

        const response = await request(app)
            .post("/api/plays")
            .send({ storyId: story.body.id });

        expect(response.status).toBe(201);
        expect(response.body.sceneId).toBe(scene.body.id);
    });

    it("should reject starting a playthrough without a starting scene", async () => {
        const story = await request(app)
            .post("/api/stories")
            .send({ title: "Story Without Start" });

        const response = await request(app)
            .post("/api/plays")
            .send({ storyId: story.body.id });

        expect(response.status).toBe(400);
        expect(response.body.error).toBe(
            "This story does not have a starting scene"
        );
    });

    it("should get an existing playthrough", async () => {
        const story = await request(app)
            .post("/api/stories")
            .send({ title: "Get Play Test" });

        const scene = await request(app)
            .post(`/api/stories/${story.body.id}/scenes`)
            .send({
                title: "Forest",
                body: "A mysterious forest.",
            });

        await request(app)
            .patch(`/api/stories/${story.body.id}`)
            .send({ startSceneId: scene.body.id });

        const play = await request(app)
            .post("/api/plays")
            .send({ storyId: story.body.id });

        const response = await request(app)
            .get(`/api/plays/${play.body.id}`);

        expect(response.status).toBe(200);
        expect(response.body.id).toBe(play.body.id);
    });

    // Test 4: Advance using a valid choice
    it("should advance a playthrough using a valid choice", async () => {
        const story = await request(app)
            .post("/api/stories")
            .send({ title: "Advance Test Story" });

        const scene1 = await request(app)
            .post(`/api/stories/${story.body.id}/scenes`)
            .send({
                title: "Forest",
                body: "You are in a forest.",
            });

        const scene2 = await request(app)
            .post(`/api/stories/${story.body.id}/scenes`)
            .send({
                title: "Cave",
                body: "You enter a cave.",
                isEnding: true,
            });

        await request(app)
            .patch(`/api/stories/${story.body.id}`)
            .send({ startSceneId: scene1.body.id });

        const choice = await request(app)
            .post(`/api/scenes/${scene1.body.id}/choices`)
            .send({
                text: "Enter the cave",
                toSceneId: scene2.body.id,
            });

        const play = await request(app)
            .post("/api/plays")
            .send({ storyId: story.body.id });

        const response = await request(app)
            .post(`/api/plays/${play.body.id}/choices`)
            .send({ choiceId: choice.body.id });

        expect(response.status).toBe(200);
        expect(response.body.sceneId).toBe(scene2.body.id);
    });

    // Test 5: Reject a choice from another scene
    it("should reject a choice that does not belong to the current scene", async () => {
        const story = await request(app)
            .post("/api/stories")
            .send({ title: "Invalid Choice Test" });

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

        const scene3 = await request(app)
            .post(`/api/stories/${story.body.id}/scenes`)
            .send({
                title: "Tower",
                body: "You reach a tower.",
                isEnding: true,
            });

        await request(app)
            .patch(`/api/stories/${story.body.id}`)
            .send({ startSceneId: scene1.body.id });

        const choice1 = await request(app)
            .post(`/api/scenes/${scene1.body.id}/choices`)
            .send({
                text: "Go to castle",
                toSceneId: scene2.body.id,
            });

        const choice2 = await request(app)
            .post(`/api/scenes/${scene2.body.id}/choices`)
            .send({
                text: "Go to tower",
                toSceneId: scene3.body.id,
            });

        const play = await request(app)
            .post("/api/plays")
            .send({ storyId: story.body.id });

        // First move to the castle
        await request(app)
            .post(`/api/plays/${play.body.id}/choices`)
            .send({ choiceId: choice1.body.id });

        // Try using the forest choice while in the castle
        const response = await request(app)
            .post(`/api/plays/${play.body.id}/choices`)
            .send({ choiceId: choice1.body.id });

        expect(response.status).toBe(409);
        expect(response.body.error).toBe(
            "This choice does not belong to the current scene"
        );

        // Check that the playthrough stayed in the castle
        const currentPlay = await request(app)
            .get(`/api/plays/${play.body.id}`);

        expect(currentPlay.body.sceneId).toBe(scene2.body.id);
    });
});