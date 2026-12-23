<h1 align="center">Interactive Fiction</h1>

<h3 align="center">Create stories. Make choices. Discover different endings.</h3>

<p align="center">
  A full-stack interactive fiction application that lets users create, edit, publish, and play branching stories. Each story is built as a network of interconnected scenes, where every choice can lead to a different outcome.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/PROJECT-INTERACTIVE%20FICTION-8A2BE2?style=for-the-badge" alt="Project">
  <img src="https://img.shields.io/badge/STATUS-IMPLEMENTATION%20COMPLETE-success?style=for-the-badge" alt="Status">
  <img src="https://img.shields.io/badge/TESTS-28%20PASSING-brightgreen?style=for-the-badge&logo=vitest" alt="Tests">
</p>

---

## Technologies

<p align="center">
  <img src="https://skillicons.dev/icons?i=js,nodejs,express,html,css,sqlite,prisma,git,github&perline=9" alt="Technology logos">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white" alt="Vitest">
  <img src="https://img.shields.io/badge/Supertest-555555?style=flat-square" alt="Supertest">
</p>

| Technology | Purpose |
|---|---|
| JavaScript | Application logic |
| Node.js | JavaScript runtime |
| Express.js | Backend API |
| Prisma ORM | Database access and management |
| SQLite | Database |
| HTML5 & CSS3 | Frontend structure and styling |
| Vanilla JavaScript | Frontend interactions |
| Vitest | Automated testing |
| Supertest | HTTP endpoint testing |

---

## Features

### Story Management

- Create, view, edit and delete stories.
- Set a starting scene.
- Publish stories after server-side validation.
- Browse stories using pagination.

### Scene Management

- Create and edit scenes.
- Add scene titles and story content.
- Mark scenes as endings.
- Delete scenes with database relationship safeguards.

### Choice Management

- Create choices connecting scenes.
- Delete existing choices.
- Prevent choices from connecting scenes belonging to different stories.

### Interactive Story Player

- Start published stories.
- Read the current scene.
- Navigate using interactive choice buttons.
- Experience different story branches and endings.

### Story Publication Validation

A story can only be published when:

- A starting scene has been selected.
- Every scene is reachable from the starting scene.
- Every scene has at least one outgoing choice or is marked as an ending.

When publication is refused, the API provides information about unreachable scenes and dead ends.

---

## Getting Started

### Prerequisites

- Node.js
- npm
- Git

### Installation

**1. Clone the repository**

```bash
git clone https://github.com/fathimagafoor2006/interactive-fiction.git
cd interactive-fiction
```

**2. Install dependencies**

```bash
npm install
```

**3. Configure environment variables**

Create a `.env` file in the project root:

```env
DATABASE_URL="file:./dev.db"
```

You can use `.env.example` as a reference.

**4. Set up the database**

```bash
npm run setup
```

This applies the Prisma database migrations and generates the Prisma Client.

**5. Start the application**

```bash
npm start
```

Open the application:

[**http://localhost:3000**](http://localhost:3000)

---

## Testing

The project uses Vitest and Supertest for automated API testing.

### Run all tests

```bash
npm test
```

### Run tests in watch mode

```bash
npm run test:watch
```

### Test Results

Latest successful test run:

| Test Suite | Tests | Result |
|---|---:|---|
| Stories API | 8 | Passed |
| Scenes API | 4 | Passed |
| Choices API | 4 | Passed |
| Story Publishing | 4 | Passed |
| Playthrough API | 5 | Passed |
| Scene Deletion API | 3 | Passed |
| **Total** | **28** | **All Passed** |

<p align="center">
  <img src="https://img.shields.io/badge/Tests-28%20Passed-success?style=for-the-badge&logo=vitest" alt="28 tests passed">
  <img src="https://img.shields.io/badge/Test%20Suites-6%20Passed-success?style=for-the-badge" alt="6 test suites passed">
</p>

---

## Database Design

The application uses four main Prisma models.

| Model | Description |
|---|---|
| Story | Stores story information and its starting scene. |
| Scene | Stores scene content and its relationship with a story. |
| Choice | Connects a source scene to a destination scene. |
| Play | Stores a playthrough and the player's current scene. |

### Relationship Design

Named Prisma relations distinguish multiple relationships between the same models.

For example, `Choice` connects to `Scene` in two different ways:

- `FromScene`: the scene where the choice originates.
- `ToScene`: the scene where the choice leads.

Similarly:

- `StoryScenes` represents all scenes belonging to a story.
- `StoryStartScene` represents the scene selected as the story's starting scene.

### Referential Integrity

| Behaviour | Where it is used | Reason |
|---|---|---|
| `Cascade` | Story → Scenes and Plays | Remove dependent records when a story is deleted. |
| `Cascade` | Scene → Outgoing Choices | Remove choices originating from a deleted scene. |
| `Restrict` | Scene → Incoming Choices | Prevent deleting a referenced destination scene. |
| `Restrict` | Scene → Plays | Prevent deleting a scene referenced by a playthrough. |
| `SetNull` | Story → Starting Scene | Clear the starting scene reference if that scene is deleted. |

---

## API Design and Validation

### HTTP Status Codes

| Status | Description |
|---|---|
| `200 OK` | Request completed successfully. |
| `201 Created` | Resource created successfully. |
| `204 No Content` | Resource deleted successfully. |
| `400 Bad Request` | Invalid input or request. |
| `404 Not Found` | Requested resource or route does not exist. |
| `409 Conflict` | Request conflicts with the current application state. |
| `500 Internal Server Error` | Unexpected server-side error. |

### Server-Side Validation

Important rules are enforced by the backend:

1. A choice cannot connect scenes belonging to different stories.
2. A player can only select a choice originating from their current scene.
3. An invalid choice that does not originate from the player's current scene is rejected with `409 Conflict`.
4. When an invalid choice is rejected, the playthrough does not advance.
5. A story must pass publication validation before it can be published.

### Centralized Error Handling

Prisma errors are handled through centralized Express middleware:

- `P2002` → `409 Conflict` for unique constraint violations.
- `P2025` → `404 Not Found` when a required record cannot be found.

Unknown API routes also return a structured JSON `404` response.

---

## Assessment Progress

### Implemented Features

- Story, scene and choice management.
- Database schema and Prisma migrations.
- Story publication validation.
- Detection of unreachable scenes and dead ends.
- Interactive story player and playthrough management.
- Server-side validation of choices.
- Safe scene deletion.
- Centralized error handling and unknown-route handling.
- Story-list pagination.
- Automated API tests.


---

## Known Limitations

- User authentication and account management are not implemented because they are outside the assignment scope.
- A drag-and-drop visual graph editor has not been implemented.

---

## Project Structure

```text
interactive-fiction/
│
├── prisma/
│   ├── migrations/
│   └── schema.prisma
│
├── public/
│   ├── index.html
│   ├── app.js
│   └── style.css
│
├── tests/
│   ├── stories.test.js
│   ├── scenes.test.js
│   ├── choices.test.js
│   ├── publishing.test.js
│   ├── plays.test.js
│   └── scene-deletion.test.js
│
├── db.js
├── server.js
├── start.js
├── requests.http
├── prisma.config.mjs
├── vitest.config.js
├── package.json
├── .env.example
└── README.md
```

---

## Project Contribution

This is an individual academic project developed with the professor's approval.

All implementation, database design, backend API development, frontend development and automated testing were completed individually.

---

##  Project Presentation

[View the Interactive Fiction Presentation (PDF)](https://drive.google.com/file/d/1GbApvn7kTlyiYQxPb6QomG8gx-PknmTm/view?usp=sharing)

---

## Repository

<p align="center">
  <a href="https://github.com/fathimagafoor2006/interactive-fiction">
    <img src="https://img.shields.io/badge/GitHub-View%20Repository-181717?style=for-the-badge&logo=github" alt="View on GitHub">
  </a>
</p>

<p align="center">
  <strong>Interactive Fiction</strong><br>
  Built with JavaScript, Node.js, Express, Prisma and SQLite.
</p>
