// Story list elements
const storiesContainer = document.getElementById("stories-container");
const createStoryBtn = document.getElementById("create-story-btn");

// Story editor elements
const storyList = document.getElementById("story-list");
const storyEditor = document.getElementById("story-editor");

const storyForm = document.getElementById("story-form");
const storyTitle = document.getElementById("story-title");
const storySummary = document.getElementById("story-summary");

const backButton = document.getElementById("back-to-stories-btn");

// Scene elements
const scenesContainer = document.getElementById("scenes-container");
const addSceneBtn = document.getElementById("add-scene-btn");
const sceneForm = document.getElementById("scene-form");
const sceneTitle = document.getElementById("scene-title");
const sceneBody = document.getElementById("scene-body");
const sceneEnding = document.getElementById("scene-ending");
const cancelSceneBtn = document.getElementById("cancel-scene-btn");

// Application state
let currentStoryId = null;
let editingSceneId = null;

// Display all stories
async function loadStories() {
  storiesContainer.innerHTML = "<p>Loading stories...</p>";

  try {
    const response = await fetch("/api/stories");

    if (!response.ok) {
      throw new Error("Could not load stories");
    }

    const stories = await response.json();

    storiesContainer.innerHTML = "";

    if (stories.length === 0) {
      storiesContainer.innerHTML =
        "<p>No stories yet. Create your first story!</p>";
      return;
    }

    stories.forEach((story) => {
      const storyCard = document.createElement("div");
      storyCard.classList.add("story-card");

      const title = document.createElement("h3");
      title.textContent = story.title;

      const summary = document.createElement("p");
      summary.textContent =
        story.summary || "No description available.";

      const status = document.createElement("p");
      status.textContent = story.published ? "Published" : "Draft";

      const editButton = document.createElement("button");
      editButton.textContent = "Edit Story";

      editButton.addEventListener("click", () => {
        openStoryEditor(story.id);
      });

      storyCard.append(title, summary, status, editButton);
      storiesContainer.appendChild(storyCard);
    });
  } catch (error) {
    storiesContainer.innerHTML =
      "<p>Something went wrong while loading stories.</p>";

    console.error(error);
  }
}

// Create a new story
async function createStory() {
  const title = prompt("Enter your story title:");

  if (!title || !title.trim()) {
    return;
  }

  try {
    const response = await fetch("/api/stories", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        title: title.trim(),
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Could not create story");
    }

    alert("Story created successfully!");

    await loadStories();
    await openStoryEditor(result.id);
  } catch (error) {
    alert(error.message);
    console.error(error);
  }
}

// Open the story editor
async function openStoryEditor(storyId) {
  try {
    const response = await fetch(`/api/stories/${storyId}`);
    const story = await response.json();

    if (!response.ok) {
      throw new Error(story.error || "Could not load story");
    }

    currentStoryId = storyId;

    storyTitle.value = story.title;
    storySummary.value = story.summary || "";

    storyList.hidden = true;
    storyEditor.hidden = false;

    resetSceneForm();

    await loadScenes(storyId);
  } catch (error) {
    alert(error.message);
    console.error(error);
  }
}

// Load scenes belonging to a story
async function loadScenes(storyId) {
  scenesContainer.innerHTML = "<p>Loading scenes...</p>";

  try {
    const response = await fetch(`/api/stories/${storyId}/scenes`);

    if (!response.ok) {
      throw new Error("Could not load scenes");
    }

    const scenes = await response.json();

    scenesContainer.innerHTML = "";

    if (scenes.length === 0) {
      scenesContainer.innerHTML =
        "<p>No scenes yet. Add your first scene!</p>";
      return;
    }

    scenes.forEach((scene) => {
      const sceneCard = document.createElement("div");
      sceneCard.classList.add("story-card");

      const title = document.createElement("h4");
      title.textContent = scene.title;

      const body = document.createElement("p");
      body.textContent = scene.body;

      const ending = document.createElement("p");
      ending.textContent = scene.isEnding
        ? "Ending scene"
        : "Normal scene";

      const editButton = document.createElement("button");
      editButton.textContent = "Edit Scene";

      editButton.addEventListener("click", () => {
        editScene(scene);
      });

      sceneCard.append(title, body, ending, editButton);
      scenesContainer.appendChild(sceneCard);
    });
  } catch (error) {
    scenesContainer.innerHTML = "<p>Could not load scenes.</p>";
    console.error(error);
  }
}

// Show the form for creating a scene
addSceneBtn.addEventListener("click", () => {
  resetSceneForm();

  sceneForm.hidden = false;
  sceneTitle.focus();
});

// Prepare the form for editing a scene
function editScene(scene) {
  editingSceneId = scene.id;

  sceneTitle.value = scene.title;
  sceneBody.value = scene.body;
  sceneEnding.checked = scene.isEnding;

  sceneForm.querySelector("h4").textContent = "Edit Scene";
  sceneForm.querySelector('button[type="submit"]').textContent =
    "Update Scene";

  sceneForm.hidden = false;

  sceneForm.scrollIntoView({
    behavior: "smooth",
    block: "center",
  });

  sceneTitle.focus();
}

// Reset the scene form
function resetSceneForm() {
  editingSceneId = null;

  sceneForm.reset();

  sceneForm.querySelector("h4").textContent = "Create a New Scene";
  sceneForm.querySelector('button[type="submit"]').textContent =
    "Save Scene";

  sceneForm.hidden = true;
}

// Cancel scene creation or editing
cancelSceneBtn.addEventListener("click", () => {
  resetSceneForm();
});

// Create or update a scene
sceneForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!currentStoryId) {
    return;
  }

  const title = sceneTitle.value.trim();
  const body = sceneBody.value.trim();
  const isEnding = sceneEnding.checked;

  if (!title || !body) {
    alert("Please enter a scene title and content.");
    return;
  }

  const isEditing = editingSceneId !== null;

  const url = isEditing
    ? `/api/scenes/${editingSceneId}`
    : `/api/stories/${currentStoryId}/scenes`;

  const method = isEditing ? "PATCH" : "POST";

  try {
    const response = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        title,
        body,
        isEnding,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.error ||
          (isEditing
            ? "Could not update scene"
            : "Could not create scene")
      );
    }

    alert(
      isEditing
        ? "Scene updated successfully!"
        : "Scene created successfully!"
    );

    resetSceneForm();

    await loadScenes(currentStoryId);
  } catch (error) {
    alert(error.message);
    console.error(error);
  }
});

// Save story changes
storyForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!currentStoryId) {
    return;
  }

  try {
    const response = await fetch(`/api/stories/${currentStoryId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        title: storyTitle.value.trim(),
        summary: storySummary.value.trim(),
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Could not update story");
    }

    alert("Story updated successfully!");

    await loadStories();
  } catch (error) {
    alert(error.message);
    console.error(error);
  }
});

// Return to the story list
backButton.addEventListener("click", () => {
  storyEditor.hidden = true;
  storyList.hidden = false;

  currentStoryId = null;

  resetSceneForm();

  loadStories();
});

// Create story button
createStoryBtn.addEventListener("click", createStory);

// Load stories when the page opens
loadStories();