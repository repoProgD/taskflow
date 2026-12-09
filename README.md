# TaskFlow

TaskFlow is a web-based project management application for students, study groups, small organizations and project teams. It brings projects, task assignments and progress tracking into one shared dashboard.

**Live site:** https://taskflow-one-bice-47.vercel.app

**Repository:** https://github.com/repoProgD/taskflow

## Team members

1. Franco Valentino Bruñini
2. Kara Lee Carver
3. Arthur de Menezes Rocha
4. Diego Ledesma

## Problem and solution

Small teams often coordinate responsibilities, deadlines, and progress across separate tools. TaskFlow brings that work into one shared workspace for students, study groups, small organizations, and project teams.

The main flow is to create an account, sign in, create a project, and add tasks with descriptions and statuses. The dashboard summarizes project progress, helping teams see priorities and follow delivery without switching between separate tools.

**Product demo:** https://taskflow-one-bice-47.vercel.app

## Demo access

TaskFlow uses **Auth.js v5** with the Credentials provider and JWT sessions.
There is no shared demo account. Graders can create their own account from the
public registration page without requesting credentials.

1. Open the [registration page](https://taskflow-one-bice-47.vercel.app/register)
   and enter a name, a unique email address, and a password with at least six
   characters.
2. Sign in at the [login page](https://taskflow-one-bice-47.vercel.app/login).
3. From **Projects**, create a project with a title, description, and optional
   due date.
4. Open the project, create tasks, and move them between **To Do**, **In
   Progress**, and **Completed**. Tasks and projects can also be edited or
   deleted.
5. Return to the dashboard to verify the project progress summary.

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
- PostgreSQL on Neon via Prisma 7.10.1 (with `@prisma/adapter-pg`); project data operations are implemented in the API
- Authentication: Auth.js v5 (Credentials provider, JWT session)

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

## Deployment

The production app is hosted on Vercel. Connect the GitHub repository to the Vercel project and use `main` as the production branch. Configure `DATABASE_URL` (pooled Neon production connection), `DIRECT_URL` (direct Neon production connection), and a unique `AUTH_SECRET` as encrypted Vercel environment variables. Never use the local `dev` database credentials in production.

After schema changes are reviewed and merged, apply pending migrations to the production database with `npx prisma migrate deploy`, then deploy from `main`. Verify the deployment at `/api/health` and test registration, sign-in, project access, and task workflows.

## Data model

`User`, `Project`, `ProjectMember` (join table with role) and `Task`. Task status values: `TODO`, `IN_PROGRESS`, `COMPLETED`. The schema is in `prisma/schema.prisma`.

## Design

- Palette: Indigo for primary actions, Slate for neutrals, Emerald for completed tasks, and Amber for in-progress tasks
- Font: Geist
- Light mode only for the MVP; color tokens are defined in `app/globals.css` with Tailwind v4 `@theme`

## API

All endpoints except `/api/health` require a signed-in session (401 otherwise).

Implemented:

| Method        | Endpoint                         | Purpose                                    |
| ------------- | -------------------------------- | ------------------------------------------ |
| GET           | `/api/health`                    | Check that the server and database respond |
| GET, POST     | `/api/projects`                  | List / create projects                     |
| GET           | `/api/projects/:projectId`       | Read a project                             |
| PATCH, DELETE | `/api/projects/:projectId`       | Update / delete a project (owner only)     |
| GET, POST     | `/api/projects/:projectId/tasks` | List / create tasks                        |
| PATCH, DELETE | `/api/tasks/:taskId`             | Update / delete a task                     |

Planned, not yet implemented:

| Method     | Endpoint       | Purpose               |
| ---------- | -------------- | --------------------- |
| GET, PATCH | `/api/profile` | Read / update profile |

Registration and sign-in are handled by server actions (`lib/auth-actions.ts`), not by an API route.

## Access rules

- Every project is visible only to its members. A non-member gets `404`, the same as a missing project, so ids are not revealed.
- Members (`MEMBER`) can read the project. Only the project owner (`OWNER`) can update or delete it; other members get `403`.
- Required fields are validated and invalid requests get `400` with a clear message (`title` and `description` are required on create).
- The owner of a new project is always the signed-in user, never a value from the request body.

## Decisions

**Database:** PostgreSQL on Neon, accessed with Prisma. Neon has two branches: `main` for production and `dev` for local development.

**Authentication:** Auth.js v5 with the Credentials provider and JWT sessions. We chose it because the team had already worked with Auth.js and felt comfortable with it. Users are stored in our own database.

**Where access rules are enforced:** in the API route handlers. Every endpoint except `/api/health` requires a session. Project and task endpoints check that the user is a member of the project. Only the project owner can update or delete a project. A task assignee must be a member of the project.

## Workflow

Feature branches, pull requests into `main`, and at least one review before merging. Tasks are tracked on the GitHub Project Board: [TaskFlow Project Board](https://github.com/users/repoProgD/projects/6).

## Known issues and next steps

- Task `dueDate` is not implemented yet (issue #36). Projects do support a due date.
- Project invitations, member management, and task assignment are supported by
  the data model and APIs but do not yet have a user-interface flow.
- The server logs a `pg` SSL-mode warning in production. It is harmless; the fix is to use `sslmode=verify-full` in the production `DATABASE_URL`.
- Automated tests are not set up yet.
