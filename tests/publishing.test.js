import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../server.js";

describe("Story publishing", () => {
  it("should reject publishing without a starting scene", async () => {
    const story = await request(app)
      .post("/api/stories")
      .send({ title: "Story Without Start" });

    const scene = await request(app)
      .post(`/api/stories/${story.body.id}/scenes`)
      .send({
        title: "First Scene",
        body: "This is the first scene.",
        isEnding: false,
      });

    const response = await request(app)
      .post(`/api/stories/${story.body.id}/publish`);

    expect(response.status).toBe(409);

    const updatedStory = await request(app)
      .get(`/api/stories/${story.body.id}`);

    expect(updatedStory.body.published).toBe(false);
  });

  it("should reject publishing with unreachable scenes", async () => {
    const story = await request(app)
      .post("/api/stories")
      .send({ title: "Story With Unreachable Scene" });

    const startScene = await request(app)
      .post(`/api/stories/${story.body.id}/scenes`)
      .send({
        title: "Starting Scene",
        body: "This is the starting scene.",
        isEnding: false,
      });

    const unreachable = await request(app)
      .post(`/api/stories/${story.body.id}/scenes`)
      .send({
        title: "Unreachable Scene",
        body: "This scene cannot be reached.",
        isEnding: true,
      });

    await request(app)
      .patch(`/api/stories/${story.body.id}`)
      .send({ startSceneId: startScene.body.id });

    const response = await request(app)
      .post(`/api/stories/${story.body.id}/publish`);

    expect(response.status).toBe(409);

    expect(response.body.details.unreachable).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: unreachable.body.id }),
      ])
    );

    const updatedStory = await request(app)
      .get(`/api/stories/${story.body.id}`);

    expect(updatedStory.body.published).toBe(false);
  });

  it("should reject publishing with dead-end scenes", async () => {
    const story = await request(app)
      .post("/api/stories")
      .send({ title: "Story With Dead End" });

    const scene = await request(app)
      .post(`/api/stories/${story.body.id}/scenes`)
      .send({
        title: "Dead End Scene",
        body: "This scene has no choices and is not an ending.",
        isEnding: false,
      });

    await request(app)
      .patch(`/api/stories/${story.body.id}`)
      .send({ startSceneId: scene.body.id });

    const response = await request(app)
      .post(`/api/stories/${story.body.id}/publish`);

    expect(response.status).toBe(409);

    expect(response.body.details.deadEnds).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: scene.body.id }),
      ])
    );

    const updatedStory = await request(app)
      .get(`/api/stories/${story.body.id}`);

    expect(updatedStory.body.published).toBe(false);
  });

  it("should publish a valid story", async () => {
    const story = await request(app)
      .post("/api/stories")
      .send({ title: "Valid Story" });

    const startScene = await request(app)
      .post(`/api/stories/${story.body.id}/scenes`)
      .send({
        title: "Starting Scene",
        body: "You begin your adventure.",
        isEnding: false,
      });

    const endingScene = await request(app)
      .post(`/api/stories/${story.body.id}/scenes`)
      .send({
        title: "Ending Scene",
        body: "Your adventure ends.",
        isEnding: true,
      });

    await request(app)
      .patch(`/api/stories/${story.body.id}`)
      .send({ startSceneId: startScene.body.id });

    await request(app)
      .post(`/api/scenes/${startScene.body.id}/choices`)
      .send({
        text: "Continue",
        toSceneId: endingScene.body.id,
      });

    const response = await request(app)
      .post(`/api/stories/${story.body.id}/publish`);

    expect(response.status).toBe(200);
    expect(response.body.published).toBe(true);
  });
});