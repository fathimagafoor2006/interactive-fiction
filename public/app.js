// Story list elements
const storiesContainer = document.getElementById("stories-container");
const createStoryBtn = document.getElementById("create-story-btn");

// Story editor elements
const storyList = document.getElementById("story-list");
const storyEditor = document.getElementById("story-editor");

const storyForm = document.getElementById("story-form");
const storyTitle = document.getElementById("story-title");
const storySummary = document.getElementById("story-summary");
const startSceneSelect = document.getElementById("start-scene");
const backButton = document.getElementById("back-to-stories-btn");
const publishStoryBtn = document.getElementById("publish-story-btn");
const publishResult = document.getElementById("publish-result");

// Scene elements
const scenesContainer = document.getElementById("scenes-container");
const addSceneBtn = document.getElementById("add-scene-btn");
const sceneForm = document.getElementById("scene-form");
const sceneTitle = document.getElementById("scene-title");
const sceneBody = document.getElementById("scene-body");
const sceneEnding = document.getElementById("scene-ending");
const cancelSceneBtn = document.getElementById("cancel-scene-btn");

// Player screen elements
const playerScreen = document.getElementById("player-screen");
const playerStoryTitle = document.getElementById("player-story-title");
const playerSceneTitle = document.getElementById("player-scene-title");
const playerSceneBody = document.getElementById("player-scene-body");
const playerChoices = document.getElementById("player-choices");
const playerStatus = document.getElementById("player-status");
const backToPlayerStoriesBtn = document.getElementById(
    "back-to-player-stories-btn"
);

// Application state
let currentStoryId = null;
let editingSceneId = null;
let currentPlayId = null;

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

            // Show Play button only for published stories
            if (story.published) {
                const playButton = document.createElement("button");
                playButton.textContent = "Play Story";
                playButton.type = "button";

                playButton.addEventListener("click", () => {
                    startStory(story);
                });

                storyCard.appendChild(playButton);
            }

            storiesContainer.appendChild(storyCard);
        });
    } catch (error) {
        storiesContainer.innerHTML =
            "<p>Something went wrong while loading stories.</p>";

        console.error(error);
    }
}

// Create a new story
function createStory() {
    const form = document.createElement("form");

    const titleInput = document.createElement("input");
    titleInput.type = "text";
    titleInput.placeholder = "Enter your story title";
    titleInput.required = true;

    const submitButton = document.createElement("button");
    submitButton.type = "submit";
    submitButton.textContent = "Create Story";

    const cancelButton = document.createElement("button");
    cancelButton.type = "button";
    cancelButton.textContent = "Cancel";

    form.append(titleInput, submitButton, cancelButton);
    storiesContainer.prepend(form);

    titleInput.focus();

    cancelButton.addEventListener("click", () => {
        form.remove();
    });

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const title = titleInput.value.trim();

        if (!title) {
            titleInput.focus();
            return;
        }

        submitButton.disabled = true;

        try {
            const response = await fetch("/api/stories", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ title }),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Could not create story");
            }

            form.remove();

            await loadStories();
            await openStoryEditor(result.id);

            const message = document.createElement("p");
            message.textContent = "Story created successfully!";
            message.setAttribute("role", "status");
            storyForm.prepend(message);

        } catch (error) {
            const message = document.createElement("p");
            message.textContent = error.message;
            message.setAttribute("role", "alert");
            form.prepend(message);

            submitButton.disabled = false;
            console.error(error);
        }
    });
}

// Open the story editor
async function openStoryEditor(storyId) {
    storyList.hidden = true;
    playerScreen.hidden = true;
    storyEditor.hidden = false;

    scenesContainer.innerHTML = "<p>Loading story...</p>";
    publishResult.textContent = "";
    publishResult.className = "";

    try {
        const response = await fetch(`/api/stories/${storyId}`);
        const story = await response.json();

        if (!response.ok) {
            throw new Error(story.error || "Could not load story");
        }

        currentStoryId = storyId;

        storyTitle.value = story.title;
        storySummary.value = story.summary || "";

        resetSceneForm();

        await loadScenes(storyId);

        startSceneSelect.value = story.startSceneId || "";
    } catch (error) {
        scenesContainer.textContent = error.message;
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

        // Fill the starting scene dropdown
        startSceneSelect.innerHTML =
            '<option value="">Select a starting scene</option>';

        scenes.forEach((scene) => {
            const option = document.createElement("option");
            option.value = scene.id;
            option.textContent = scene.title;
            startSceneSelect.appendChild(option);
        });

        scenesContainer.innerHTML = "";

        if (scenes.length === 0) {
            scenesContainer.innerHTML =
                "<p>No scenes yet. Add your first scene!</p>";
            return;
        }

        for (const scene of scenes) {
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

            // Choices section
            const choicesSection = document.createElement("div");
            const choicesTitle = document.createElement("h5");
            choicesTitle.textContent = "Choices";

            const choicesList = document.createElement("div");

            const choicesResponse = await fetch(
                `/api/scenes/${scene.id}/choices`
            );

            if (!choicesResponse.ok) {
                throw new Error("Could not load choices");
            }

            const choices = await choicesResponse.json();

            choices.forEach((choice) => {
                const choiceItem = document.createElement("div");

                const destination = scenes.find(
                    (item) => item.id === choice.toSceneId
                );

                const choiceText = document.createElement("span");
                choiceText.textContent = `${choice.text} → ${destination ? destination.title : "Unknown scene"
                    }`;

                const deleteButton = document.createElement("button");
                deleteButton.textContent = "Delete";
                deleteButton.type = "button";

                deleteButton.addEventListener("click", async () => {
                    if (
                        confirm(
                            "Are you sure you want to delete this choice?"
                        )
                    ) {
                        await deleteChoice(choice.id, storyId);
                    }
                });

                choiceItem.append(choiceText, deleteButton);
                choicesList.appendChild(choiceItem);
            });

            if (choices.length === 0) {
                choicesList.textContent = "No choices yet.";
            }

            choicesSection.append(choicesTitle, choicesList);
            sceneCard.appendChild(choicesSection);

            // New choice form
            const choiceForm = document.createElement("form");

            const choiceInput = document.createElement("input");
            choiceInput.type = "text";
            choiceInput.placeholder = "Enter choice text";
            choiceInput.required = true;

            const destinationSelect = document.createElement("select");
            destinationSelect.required = true;

            destinationSelect.innerHTML =
                '<option value="">Select destination scene</option>';

            scenes.forEach((destinationScene) => {
                const option = document.createElement("option");
                option.value = destinationScene.id;
                option.textContent = destinationScene.title;
                destinationSelect.appendChild(option);
            });

            const saveButton = document.createElement("button");
            saveButton.type = "submit";
            saveButton.textContent = "Add Choice";

            choiceForm.append(choiceInput, destinationSelect, saveButton);

            choiceForm.addEventListener("submit", async (event) => {
                event.preventDefault();

                await createChoice(
                    scene.id,
                    choiceInput.value.trim(),
                    Number(destinationSelect.value),
                    storyId
                );
            });

            sceneCard.appendChild(choiceForm);
            scenesContainer.appendChild(sceneCard);
        }
    } catch (error) {
        scenesContainer.textContent = error.message;
        console.error(error);
    }
}

// Create a new choice
async function createChoice(fromSceneId, text, toSceneId, storyId) {
    if (!text || !toSceneId) {
        const message = document.createElement("p");
        message.textContent =
            "Please enter choice text and select a destination.";
        message.setAttribute("role", "alert");
        scenesContainer.prepend(message);
        return;
    }

    try {
        const response = await fetch(
            `/api/scenes/${fromSceneId}/choices`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    text,
                    toSceneId,
                }),
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Could not create choice");
        }

        await loadScenes(storyId);

        const message = document.createElement("p");
        message.textContent = "Choice created successfully!";
        message.setAttribute("role", "status");
        scenesContainer.prepend(message);

    } catch (error) {
        const message = document.createElement("p");
        message.textContent = error.message;
        message.setAttribute("role", "alert");
        scenesContainer.prepend(message);

        console.error(error);
    }
}

// Delete a choice
async function deleteChoice(choiceId, storyId) {
    try {
        const response = await fetch(`/api/choices/${choiceId}`, {
            method: "DELETE",
        });

        if (!response.ok) {
            throw new Error("Could not delete choice");
        }

        await loadScenes(storyId);

        const message = document.createElement("p");
        message.textContent = "Choice deleted successfully!";
        message.setAttribute("role", "status");
        scenesContainer.prepend(message);

    } catch (error) {
        const message = document.createElement("p");
        message.textContent = error.message;
        message.setAttribute("role", "alert");
        scenesContainer.prepend(message);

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
        const message = document.createElement("p");
        message.textContent = "Please enter a scene title and content.";
        message.setAttribute("role", "alert");
        sceneForm.prepend(message);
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

        resetSceneForm();

        await loadScenes(currentStoryId);

        const message = document.createElement("p");
        message.textContent = isEditing
            ? "Scene updated successfully!"
            : "Scene created successfully!";
        message.setAttribute("role", "status");
        scenesContainer.prepend(message);

    } catch (error) {
        const message = document.createElement("p");
        message.textContent = error.message;
        message.setAttribute("role", "alert");
        scenesContainer.prepend(message);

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
                ...(startSceneSelect.value && {
                    startSceneId: Number(startSceneSelect.value),
                }),
            }),
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Could not update story");
        }

        await loadStories();

        const message = document.createElement("p");
        message.textContent = "Story updated successfully!";
        message.setAttribute("role", "status");
        storyForm.prepend(message);

    } catch (error) {
        const message = document.createElement("p");
        message.textContent = error.message;
        message.setAttribute("role", "alert");
        storyForm.prepend(message);

        console.error(error);
    }
});
// Return to the story list from the editor
backButton.addEventListener("click", () => {
    storyEditor.hidden = true;
    storyList.hidden = false;

    currentStoryId = null;

    resetSceneForm();

    loadStories();
});

// Create story button
createStoryBtn.addEventListener("click", createStory);

// Publish the current story
publishStoryBtn.addEventListener("click", async () => {
    if (!currentStoryId) {
        return;
    }

    publishResult.textContent = "Checking story...";
    publishResult.className = "";

    publishStoryBtn.disabled = true;

    try {
        const response = await fetch(
            `/api/stories/${currentStoryId}/publish`,
            {
                method: "POST",
            }
        );

        const result = await response.json();

        if (!response.ok) {
            const details = result.details;

            let message = result.error || "Could not publish story.";

            if (details) {
                if (details.unreachable?.length > 0) {
                    message += "\n\nUnreachable scenes:\n";
                    message += details.unreachable
                        .map((scene) => `- ${scene.title}`)
                        .join("\n");
                }

                if (details.deadEnds?.length > 0) {
                    message += "\n\nScenes without choices:\n";
                    message += details.deadEnds
                        .map((scene) => `- ${scene.title}`)
                        .join("\n");
                }
            }

            throw new Error(message);
        }

        publishResult.textContent = "Story published successfully!";
        publishResult.className = "publish-success";

        await loadStories();
    } catch (error) {
        publishResult.textContent = error.message;
        publishResult.className = "publish-error";

        console.error(error);
    } finally {
        publishStoryBtn.disabled = false;
    }
});

// Start a new playthrough
async function startStory(story) {
    playerStatus.textContent = "Starting story...";
    playerChoices.innerHTML = "";

    storyList.hidden = true;
    storyEditor.hidden = true;
    playerScreen.hidden = false;

    playerStoryTitle.textContent = story.title;

    try {
        const response = await fetch("/api/plays", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                storyId: story.id,
            }),
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Could not start story");
        }

        currentPlayId = result.id;

        await loadCurrentScene();
    } catch (error) {
        playerStatus.textContent = error.message;
        console.error(error);
    }
}

// Load the current scene of a playthrough
async function loadCurrentScene() {
    if (!currentPlayId) {
        return;
    }

    playerStatus.textContent = "Loading scene...";
    playerChoices.innerHTML = "";

    try {
        const response = await fetch(`/api/plays/${currentPlayId}`);
        const play = await response.json();

        if (!response.ok) {
            throw new Error(play.error || "Could not load scene");
        }

        const scene = play.scene;

        playerSceneTitle.textContent = scene.title;
        playerSceneBody.textContent = scene.body;

        playerStatus.textContent = "";

        // If this is an ending scene, show an ending message
        if (scene.isEnding) {
            playerStatus.textContent = "The End.";
            return;
        }

        const choices = scene.outgoingChoices || [];

        if (choices.length === 0) {
            playerStatus.textContent = "There are no choices available.";
            return;
        }

        // Display available choices
        choices.forEach((choice) => {
            const choiceButton = document.createElement("button");

            choiceButton.type = "button";
            choiceButton.textContent = choice.text;

            choiceButton.addEventListener("click", () => {
                selectChoice(choice.id);
            });

            playerChoices.appendChild(choiceButton);
        });
    } catch (error) {
        playerStatus.textContent = error.message;
        console.error(error);
    }
}

// Select a choice and advance to the next scene
async function selectChoice(choiceId) {
    if (!currentPlayId) {
        return;
    }

    playerStatus.textContent = "Moving to the next scene...";

    const buttons = playerChoices.querySelectorAll("button");

    buttons.forEach((button) => {
        button.disabled = true;
    });

    try {
        const response = await fetch(
            `/api/plays/${currentPlayId}/choices`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    choiceId,
                }),
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Could not select choice");
        }

        await loadCurrentScene();
    } catch (error) {
        playerStatus.textContent = error.message;

        buttons.forEach((button) => {
            button.disabled = false;
        });

        console.error(error);
    }
}

// Return to the story list from the player
backToPlayerStoriesBtn.addEventListener("click", () => {
    playerScreen.hidden = true;
    storyEditor.hidden = true;
    storyList.hidden = false;

    currentPlayId = null;

    playerSceneTitle.textContent = "";
    playerSceneBody.textContent = "";
    playerChoices.innerHTML = "";
    playerStatus.textContent = "";

    loadStories();
});

// Load stories when the page opens
loadStories();