# TaskFlow Code Review Report

## Scope

This review covers the TaskFlow project and task workflows, the server-side access model, and the documented deployment path. It reflects the code in this repository; it is not a review of a separate portfolio site.

## Findings

- **Medium: automated regression coverage is not configured.** The project has no test script or test framework, so project/task API behavior and authorization rules currently depend on manual verification. Add an automated test strategy after the team's open testing decision is resolved.
- **Low: task due dates are not supported.** Projects have a due date, but the `Task` model does not. Confirm issue #36's scope and acceptance criteria before adding the field through a schema change and reviewed migration.
- **Follow-up: verify production after each release.** The production database and authentication configuration are environment-specific. Check `/api/health`, registration, sign-in, project access, and task operations after deployment; do not use the local Neon `dev` branch for production.

## Strengths

- Project and task operations are protected by authenticated API routes and membership/ownership checks.
- Project and task data is persisted through Prisma rather than being limited to browser state.
- Task statuses use the shared `TODO`, `IN_PROGRESS`, and `COMPLETED` enum values.

## Verification Notes

Run the repository lint, format, and production build checks before merging. End-to-end verification that requires Neon or Auth.js credentials must use the team's configured environment; do not include credentials in this report.
