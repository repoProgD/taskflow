# TaskFlow

TaskFlow is a web-based project management application for students, study groups, small organizations and project teams. It brings projects, task assignments and progress tracking into one shared dashboard.

**Live site:** https://taskflow-wdd-430-14.vercel.app

## Team members

1. Franco Valentino Bruñini
2. Kara Lee Carver
3. Arthur de Menezes Rocha
4. Diego Ledesma

## Problem and solution

Small teams often coordinate responsibilities, deadlines and progress across separate tools. TaskFlow puts project and task organization in one place so teams can see what needs attention and who is responsible. Features are planned in the [project specification](https://github.com/repoProgD/taskflow/blob/main/docs/specification.md).

## Team deliverables

- [Team meeting summary](https://github.com/repoProgD/taskflow/blob/main/docs/team-meeting-summary.md)
- [Project specification](https://github.com/repoProgD/taskflow/blob/main/docs/specification.md)
- [Project board issue drafts](https://github.com/repoProgD/taskflow/blob/main/docs/project-board-issues.md)
- [Code review report and issue draft](https://github.com/repoProgD/taskflow/blob/main/docs/code-review-report.md)

The published code-review issue URL should be added to the relevant document after the issue is created on GitHub.

## Technology

- Next.js (App Router), React, TypeScript (strict)
- Tailwind CSS v4 with the Geist font
- Hosting: Vercel
- ESLint and Prettier (with `eslint-config-prettier`)
- Automated tests: not yet set up
- PostgreSQL on Neon via Prisma 7.10.1 (with `@prisma/adapter-pg`); project data operations are implemented in the API

## Local setup

1. Clone the repository and run `npm ci`. Do not run `npm install prisma` or `prisma@latest`: versions are pinned.
2. Copy `.env.example` to `.env`, fill in the database URLs (`DATABASE_URL` pooled, `DIRECT_URL` direct), and replace `AUTH_SECRET` with a unique random value for this environment. Ask a teammate for the database values. Never share or commit `.env`.
3. Run `npx prisma migrate status` to check the connection.
4. Run `npm run dev` and open http://localhost:3000.

### Neon branches

- `main` (production): used by the deployed site. Do not use it locally.
- `dev`: use this one for local development.

Make sure the connection strings in your `.env` point to the `dev` branch.

Do not run `prisma migrate dev`, `migrate reset` or `db push` against a shared database. Schema changes go through a pull request.

## Data model

`User`, `Project`, `ProjectMember` (join table with role) and `Task`. Task status values: `TODO`, `IN_PROGRESS`, `COMPLETED`. The schema is in `prisma/schema.prisma`.

## Design

- Palette: Indigo for primary actions, Slate for neutrals, Emerald for completed tasks, and Amber for in-progress tasks
- Font: Geist
- Light mode only for the MVP; color tokens are defined in `app/globals.css` with Tailwind v4 `@theme`

## API

Implemented:
All endpoints except `/api/health` require a signed-in session (401 otherwise).

Implemented:

| Method         | Endpoint                   | Purpose                                    |
| -------------- | -------------------------- | ------------------------------------------ |
| GET            | `/api/health`              | Check that the server and database respond |
| GET, POST      | `/api/projects`            | List / create projects                     |
| GET            | `/api/projects/:projectId` | Read a project                             |
| PATCH, DELETE  | `/api/projects/:projectId` | Update / delete a project (owner only)     |

In review (PR #35):

| Method        | Endpoint                         | Purpose             |
| ------------- | -------------------------------- | ------------------- |
| GET, POST     | `/api/projects/:projectId/tasks` | List / create tasks |
| PATCH, DELETE | `/api/tasks/:taskId`             | Update / delete a task |

Planned, not yet implemented:

| Method     | Endpoint         | Purpose               |
| ---------- | ---------------- | --------------------- |
| GET, PATCH | `/api/profile`   | Read / update profile |

Registration and sign-in are handled by server actions (`lib/auth-actions.ts`), not by an API route.

## Access rules

- Every project is visible only to its members. A non-member gets `404`, the same as a missing project, so ids are not revealed.
- Members (`MEMBER`) can read the project. Only the project owner (`OWNER`) can update or delete it; other members get `403`.
- Required fields are validated and invalid requests get `400` with a clear message (`title` and `description` are required on create).
- The owner of a new project is always the signed-in user, never a value from the request body.

## Workflow

Feature branches, pull requests into `main`, and at least one review before merging. Tasks are tracked on the GitHub Project Board: [TaskFlow Project Board](https://github.com/users/repoProgD/projects/6).

## Known issues and next steps

- Task API (PR #35) and dashboard (PR #37) are pending review
- Task `dueDate` is not implemented yet (issue #36)
- Automated tests not yet set up
- Migrations are applied to the Neon `dev` branch; the production (`main`) migration is pending

