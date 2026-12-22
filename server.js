import express from "express";
import prisma from "./db.js";

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static("public"));

// GET all stories
app.get("/api/stories", async (req, res) => {
  try {
    const stories = await prisma.story.findMany();

    res.json(stories);
  } catch (error) {
    res.status(500).json({ error: "Could not fetch stories" });
  }
});

app.get("/api/stories/:id", async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid story ID" });
  }

  const story = await prisma.story.findUnique({
    where: { id },
    include: { scenes: true },
  });

  if (!story) {
    return res.status(404).json({ error: "Story not found" });
  }

  res.json(story);
});

// Delete a story
app.delete("/api/stories/:id", async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: "Invalid story ID" });
  }

  const story = await prisma.story.findUnique({
    where: { id },
  });

  if (!story) {
    return res.status(404).json({ error: "Story not found" });
  }

  await prisma.story.delete({
    where: { id },
  });

  res.status(204).send();
});

// CREATE a story
app.post("/api/stories", async (req, res) => {
  try {
    const { title, summary } = req.body;

    if (!title) {
      return res.status(400).json({ error: "Title is required" });
    }

    const story = await prisma.story.create({
      data: {
        title,
        summary,
      },
    });

    res.status(201).json(story);
  } catch (error) {
    res.status(500).json({ error: "Could not create story" });
  }
});

// UPDATE a story
app.patch("/api/stories/:id", async (req, res) => {
  try {
    const storyId = Number(req.params.id);
    const { title, summary, startSceneId } = req.body;

    const story = await prisma.story.findUnique({
      where: { id: storyId },
    });

    if (!story) {
      return res.status(404).json({ error: "Story not found" });
    }

    if (startSceneId !== undefined) {
      const scene = await prisma.scene.findUnique({
        where: { id: Number(startSceneId) },
      });

      if (!scene || scene.storyId !== storyId) {
        return res.status(400).json({
          error: "Starting scene must belong to this story",
        });
      }
    }

    const updatedStory = await prisma.story.update({
      where: { id: storyId },
      data: {
        ...(title !== undefined && { title }),
        ...(summary !== undefined && { summary }),
        ...(startSceneId !== undefined && {
          startSceneId: Number(startSceneId),
        }),
      },
    });

    res.json(updatedStory);
  } catch (error) {
    res.status(500).json({ error: "Could not update story" });
  }
});

// PUBLISH a story
app.post("/api/stories/:id/publish", async (req, res) => {
  try {
    const storyId = Number(req.params.id);

    if (!Number.isInteger(storyId) || storyId <= 0) {
      return res.status(400).json({ error: "Valid story ID is required" });
    }

    // Get the story with its scenes and choices
    const story = await prisma.story.findUnique({
      where: { id: storyId },
      include: {
        scenes: {
          include: {
            outgoingChoices: true,
          },
        },
      },
    });

    if (!story) {
      return res.status(404).json({ error: "Story not found" });
    }

    // Check 1: Starting scene exists
    if (!story.startSceneId) {
      await prisma.story.update({
        where: { id: storyId },
        data: { published: false },
      });
      return res.status(409).json({
        error: "This story cannot be published",
        details: {
          unreachable: story.scenes.map(({ id, title }) => ({ id, title })),
          deadEnds: [],
        },
      });
    }

    // Check 2: Find all reachable scenes using BFS
    const visited = new Set();
    const queue = [story.startSceneId];

    while (queue.length > 0) {
      const currentSceneId = queue.shift();

      if (visited.has(currentSceneId)) {
        continue;
      }

      visited.add(currentSceneId);

      const currentScene = story.scenes.find(
        (scene) => scene.id === currentSceneId
      );

      if (currentScene) {
        for (const choice of currentScene.outgoingChoices) {
          if (!visited.has(choice.toSceneId)) {
            queue.push(choice.toSceneId);
          }
        }
      }
    }

    // Find unreachable scenes
    const unreachable = story.scenes
      .filter((scene) => !visited.has(scene.id))
      .map(({ id, title }) => ({ id, title }));

    // Check 3: Find dead ends
    const deadEnds = story.scenes
      .filter((scene) => !scene.isEnding && scene.outgoingChoices.length === 0)
      .map(({ id, title }) => ({ id, title }));

    // Refuse publication if the graph is broken
    if (unreachable.length > 0 || deadEnds.length > 0) {
      await prisma.story.update({
        where: { id: storyId },
        data: { published: false },
      });

      return res.status(409).json({
        error: "This story cannot be published",
        details: {
          unreachable,
          deadEnds,
        },
      });
    }

    // Publish the story
    const publishedStory = await prisma.story.update({
      where: { id: storyId },
      data: { published: true },
    });

    res.status(200).json(publishedStory);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not publish story" });
  }
});

// CREATE a scene
app.post("/api/stories/:id/scenes", async (req, res) => {
  try {
    const storyId = Number(req.params.id);
    const { title, body, isEnding } = req.body;

    if (!title || !body) {
      return res.status(400).json({
        error: "Title and body are required",
      });
    }

    const story = await prisma.story.findUnique({
      where: { id: storyId },
    });

    if (!story) {
      return res.status(404).json({ error: "Story not found" });
    }

    const scene = await prisma.scene.create({
      data: {
        title,
        body,
        isEnding: isEnding ?? false,
        storyId,
      },
    });

    res.status(201).json(scene);
  } catch (error) {
    res.status(500).json({ error: "Could not create scene" });
  }
});

// GET scenes belonging to a story
app.get("/api/stories/:id/scenes", async (req, res) => {
  try {
    const storyId = Number(req.params.id);

    const scenes = await prisma.scene.findMany({
      where: { storyId },
    });

    res.json(scenes);
  } catch (error) {
    res.status(500).json({ error: "Could not fetch scenes" });
  }
});

// UPDATE a scene
app.patch("/api/scenes/:id", async (req, res) => {
  try {
    const sceneId = Number(req.params.id);
    const { title, body, isEnding } = req.body;

    const scene = await prisma.scene.findUnique({
      where: { id: sceneId },
    });

    if (!scene) {
      return res.status(404).json({ error: "Scene not found" });
    }

    const updatedScene = await prisma.scene.update({
      where: { id: sceneId },
      data: {
        ...(title !== undefined && { title }),
        ...(body !== undefined && { body }),
        ...(isEnding !== undefined && { isEnding }),
      },
    });

    res.json(updatedScene);
  } catch (error) {
    res.status(500).json({ error: "Could not update scene" });
  }
});

// DELETE a scene
app.delete("/api/scenes/:id", async (req, res) => {
    try {
        const sceneId = Number(req.params.id);

        if (!Number.isInteger(sceneId) || sceneId <= 0) {
            return res.status(400).json({
                error: "Invalid scene ID",
            });
        }

        const scene = await prisma.scene.findUnique({
            where: { id: sceneId },
            include: {
                incomingChoices: true,
                plays: true,
            },
        });

        if (!scene) {
            return res.status(404).json({
                error: "Scene not found",
            });
        }

        if (scene.incomingChoices.length > 0) {
            return res.status(409).json({
                error: "Cannot delete this scene because other choices point to it",
            });
        }

        if (scene.plays.length > 0) {
            return res.status(409).json({
                error: "Cannot delete this scene because it is used by a playthrough",
            });
        }

        await prisma.scene.delete({
            where: { id: sceneId },
        });

        res.status(204).send();
    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: "Could not delete scene",
        });
    }
});

// CREATE a choice
app.post("/api/scenes/:id/choices", async (req, res) => {
  try {
    const fromSceneId = Number(req.params.id);
    const { text, toSceneId } = req.body;

    if (!text || !toSceneId) {
      return res.status(400).json({
        error: "Choice text and destination scene are required",
      });
    }

    const fromScene = await prisma.scene.findUnique({
      where: { id: fromSceneId },
    });

    if (!fromScene) {
      return res.status(404).json({ error: "Source scene not found" });
    }

    const toScene = await prisma.scene.findUnique({
      where: { id: Number(toSceneId) },
    });

    if (!toScene) {
      return res.status(404).json({ error: "Destination scene not found" });
    }

    if (fromScene.storyId !== toScene.storyId) {
      return res.status(400).json({
        error: "Both scenes must belong to the same story",
      });
    }

    const choice = await prisma.choice.create({
      data: {
        text,
        fromSceneId,
        toSceneId: Number(toSceneId),
      },
    });

    res.status(201).json(choice);
  } catch (error) {
    res.status(500).json({ error: "Could not create choice" });
  }
});

// GET choices belonging to a scene
app.get("/api/scenes/:id/choices", async (req, res) => {
  try {
    const sceneId = Number(req.params.id);

    const choices = await prisma.choice.findMany({
      where: { fromSceneId: sceneId },
    });

    res.json(choices);
  } catch (error) {
    res.status(500).json({ error: "Could not fetch choices" });
  }
});

// DELETE a choice
app.delete("/api/choices/:id", async (req, res) => {
  try {
    const choiceId = Number(req.params.id);

    if (!Number.isInteger(choiceId) || choiceId <= 0) {
      return res.status(400).json({ error: "Invalid choice ID" });
    }

    const choice = await prisma.choice.findUnique({
      where: { id: choiceId },
    });

    if (!choice) {
      return res.status(404).json({ error: "Choice not found" });
    }

    await prisma.choice.delete({
      where: { id: choiceId },
    });

    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: "Could not delete choice" });
  }
});

// Homepage
app.get("/", (req, res) => {
  res.send("Interactive Fiction API is running!");
});

// START a new playthrough
app.post("/api/plays", async (req, res) => {
  try {
    const { storyId } = req.body;

    if (!Number.isInteger(storyId) || storyId <= 0) {
      return res.status(400).json({ error: "Valid story ID is required" });
    }

    const story = await prisma.story.findUnique({
      where: { id: storyId },
      include: { startScene: true },
    });

    if (!story) {
      return res.status(404).json({ error: "Story not found" });
    }

    if (!story.startScene) {
      return res.status(400).json({
        error: "This story does not have a starting scene",
      });
    }

    const play = await prisma.play.create({
      data: {
        storyId: story.id,
        sceneId: story.startScene.id,
      },
      include: {
        scene: {
          select: {
            id: true,
            title: true,
            body: true,
            isEnding: true,
            storyId: true,
          },
        },
      },
    });

    res.status(201).json(play);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not start playthrough" });
  }
});

// GET an existing playthrough
app.get("/api/plays/:id", async (req, res) => {
  try {
    const playId = Number(req.params.id);

    if (!Number.isInteger(playId) || playId <= 0) {
      return res.status(400).json({ error: "Valid play ID is required" });
    }

    const play = await prisma.play.findUnique({
      where: { id: playId },
      include: {
        scene: {
          include: {
            outgoingChoices: {
              include: {
                toScene: true,
              },
            },
          },
        },
      },
    });

    if (!play) {
      return res.status(404).json({ error: "Playthrough not found" });
    }

    res.status(200).json(play);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not retrieve playthrough" });
  }
});

// ADVANCE a playthrough to the next scene
app.post("/api/plays/:id/choices", async (req, res) => {
  try {
    const playId = Number(req.params.id);
    const { choiceId } = req.body;

    if (!Number.isInteger(playId) || playId <= 0) {
      return res.status(400).json({ error: "Valid play ID is required" });
    }

    if (!Number.isInteger(choiceId) || choiceId <= 0) {
      return res.status(400).json({ error: "Valid choice ID is required" });
    }

    // Find the playthrough
    const play = await prisma.play.findUnique({
      where: { id: playId },
    });

    if (!play) {
      return res.status(404).json({ error: "Playthrough not found" });
    }

    // Find the selected choice
    const choice = await prisma.choice.findUnique({
      where: { id: choiceId },
      include: {
        fromScene: true,
        toScene: true,
      },
    });

    if (!choice) {
      return res.status(404).json({ error: "Choice not found" });
    }

    // Check that the choice belongs to the current scene
    if (choice.fromSceneId !== play.sceneId) {
      return res.status(409).json({
        error: "This choice does not belong to the current scene",
      });
    }

    // Move the playthrough to the destination scene
    const updatedPlay = await prisma.play.update({
      where: { id: playId },
      data: {
        sceneId: choice.toSceneId,
      },
      include: {
        scene: true,
      },
    });

    res.status(200).json(updatedPlay);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not advance playthrough" });
  }
});

export default app;