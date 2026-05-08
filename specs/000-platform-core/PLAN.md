# PLAN: SpecForge Platform Core

## Delivery strategy

Build the platform core vertically, starting with project and stage data that can run locally without external services. Keep Git as the source of truth for artifacts and use the database for indexes, runtime state and audit events.

## Phase 0: Foundation checkpoint

Goal: confirm the starter platform can build and run locally.

Scope:

- Monorepo layout.
- Web/API/worker skeletons.
- Docker Compose dependencies.
- Health endpoints.
- Basic UI shell.

Exit criteria:

- `scripts/test.sh` has meaningful checks.
- API health endpoint responds locally.
- Web app starts and shows the stage workspace.

## Phase 1: SDD core domain

Goal: make stage, artifact and stale behavior reusable across API and worker.

Scope:

- Stage model.
- Artifact model.
- Stale propagation rules.
- Stage transition validation.
- Unit tests.

Exit criteria:

- SDD core has unit tests for downstream stages, artifact classification and stale propagation.
- API imports SDD core instead of duplicating stage constants.
- Stage transition rules are explicit.

## Phase 2: Project and feature API

Goal: expose enough API surface for the UI to stop relying on mock data.

Scope:

- Project model.
- Feature model.
- Stage state model.
- Artifact metadata model.
- In-memory repository first, PostgreSQL repository next.
- Endpoints for list/create/read/update flows.

Exit criteria:

- UI can list projects and open one project.
- UI can create and open a feature workspace.
- API can return stage cards with artifact and stale metadata.

## Phase 3: Local Git provider

Goal: support real artifact reads and writes against a local repository path.

Scope:

- Local filesystem Git provider.
- Read/write artifact files.
- Create feature branch.
- Commit spec changes.
- Detect dirty/conflicted state.
- Audit visible Git operations.

Exit criteria:

- Creating a feature creates a branch and research artifact.
- Editing spec artifacts produces explicit commits.
- Git failures are visible in API responses and UI state.

## Phase 4: UI data integration

Goal: replace static mock UI with API-backed workflow state.

Scope:

- Project header from API data.
- Stage cards from API data.
- Specification workspace from artifact metadata.
- Stale indicators and reasons.
- Platform scope badges.
- Loading, empty and error states.

Exit criteria:

- Main workspace renders from API responses.
- User can see stale downstream artifacts.
- UI handles missing project, empty feature list and API failure states.

## Phase 5: Docker sandbox MVP

Goal: run a feature branch in a local Docker sandbox and surface evidence.

Scope:

- Docker sandbox provider.
- Worker job for create/start/stop/rebuild/destroy.
- Log streaming endpoint.
- Preview endpoint model.
- Resource usage model.
- Test command execution.

Exit criteria:

- User can start, stop and rebuild a sandbox.
- Logs and preview URLs are visible.
- Test command result is captured as Build & Test evidence.

## Phase 6: Release prep and GitHub skeleton

Goal: generate review material and prepare for external provider integration.

Scope:

- MR/PR summary generation.
- Release notes, rollback notes and handoff notes.
- Local diff summary.
- GitHub provider skeleton.
- PR/MR creation interface.

Exit criteria:

- User can generate a PR/MR description from spec artifacts and test evidence.
- Release Prep blocks unresolved stale artifacts unless waived.
- GitHub provider has compile-time interface coverage.

## Cross-cutting work

- Audit log for Git, sandbox and stage transition actions.
- Error model shared by API and UI.
- Smoke tests for API and frontend.
- Runbook updates for local development.
- Accessibility pass for primary workflow controls.

