# TASKS: SpecForge Platform Core

## Current status

- [x] T-001: Create monorepo structure
- [x] T-002: Create Next.js web app skeleton
- [x] T-003: Create Go API skeleton
- [x] T-004: Create worker skeleton
- [x] T-005: Add Docker Compose for PostgreSQL/Redis/NATS
- [x] T-006: Make `scripts/test.sh` run Go package tests and frontend checks.
- [x] T-007: Add local run smoke check for API `/healthz`.
- [x] T-008: Document required local tools in `docs/operations/LOCAL_RUNBOOK.md`.
- [x] T-010: Implement stage model
- [x] T-011: Implement artifact model
- [x] T-012: Implement stale propagation rules
- [x] T-050: Add unit tests for stale propagation
- [x] T-101: Add project domain model.
- [x] T-102: Add feature domain model.
- [x] T-103: Add stage state domain model with status, blockers and stale summary.
- [x] T-104: Add artifact metadata domain model.
- [x] T-105: Implement in-memory project repository for local development.
- [x] T-106: Implement `GET /api/v1/projects`.
- [x] T-107: Implement `POST /api/v1/projects`.
- [x] T-108: Implement `GET /api/v1/projects/{projectID}`.
- [x] T-109: Implement `GET /api/v1/projects/{projectID}/features`.
- [x] T-110: Implement `POST /api/v1/projects/{projectID}/features`.
- [x] T-111: Implement `GET /api/v1/projects/{projectID}/features/{featureID}/stages`.
- [x] T-112: Implement `GET /api/v1/projects/{projectID}/features/{featureID}/artifacts`.
- [x] T-113: Implement `POST /api/v1/projects/{projectID}/features/{featureID}/artifacts/{artifactID}/waive-stale`.
- [x] T-114: Add API smoke tests for health, projects and stages.
- [x] T-020: Implement left sidebar
- [x] T-021: Implement project header
- [x] T-022: Implement stage cards
- [x] T-023: Implement specification workspace
- [x] T-024: Implement sandbox panel
- [x] T-026: Add project list and empty state.
- [x] T-027: Add create project form.
- [x] T-028: Add create feature form.
- [x] T-029: Replace stage card mock data with API data.
- [x] T-060: Replace project header mock data with API data.
- [x] T-061: Render artifact list with stale reason and action state.
- [x] T-062: Add API loading, empty and error states.

## Foundation

## SDD Core

- [x] T-013: Add stage transition validation
- [x] T-014: Add stale waiver model with required reason and actor.
- [x] T-015: Add artifact path classification helpers for known SpecForge files.
- [x] T-016: Add tests for stage transition validation and artifact path classification.

## API

- [ ] T-100: Define API response envelope and error format.

## UI

- [ ] T-025: Implement license-safe building blocks panel
- [ ] T-063: Add frontend smoke test for stage workspace rendering.

## Sandbox

- [x] T-030: Define SandboxProvider interface
- [x] T-031: Implement DockerSandboxProvider stub
- [x] T-032: Add sandbox logs streaming API
- [x] T-033: Add preview endpoint model
- [x] T-034: Add sandbox environment model.
- [x] T-035: Add sandbox job model for create/start/stop/rebuild/destroy.
- [x] T-036: Add worker command execution contract.
- [x] T-037: Persist sandbox run evidence as `sandbox-run.md`.
- [x] T-038: Persist test command evidence as `test-report.md`.
- [x] T-039: Add Android build/test command presets.

## Git

- [ ] T-040: Define GitProvider interface
- [x] T-041: Implement local filesystem provider for development
- [ ] T-042: Add GitHub provider skeleton
- [x] T-043: Add branch creation for feature workspaces.
- [x] T-044: Add artifact read/write operations.
- [x] T-045: Add explicit commit operation for spec changes.
- [ ] T-046: Add dirty/conflicted repository state detection.
- [ ] T-047: Add local diff summary generation.
- [x] T-048: Add provider interface tests.

## Release Prep

- [ ] T-070: Add release readiness model.
- [ ] T-071: Block release readiness on unresolved stale artifacts.
- [ ] T-072: Generate PR/MR description from spec artifacts, tasks, tests and risks.
- [ ] T-073: Generate release notes.
- [ ] T-074: Generate rollback notes.
- [ ] T-075: Generate handoff notes.
- [ ] T-076: Add PR/MR preparation API endpoint.
- [ ] T-077: Add Release Prep UI panel.

## Persistence

- [ ] T-080: Choose first persistence path for API state: in-memory plus migrations, or PostgreSQL immediately.
- [ ] T-081: Add PostgreSQL schema for projects, features, artifact indexes and audit events.
- [ ] T-082: Add repository implementation backed by PostgreSQL.
- [ ] T-083: Add migration runner.
- [ ] T-084: Add seed data for local development.

## Audit and Observability

- [ ] T-090: Add audit event model.
- [ ] T-091: Record project, feature, Git, sandbox and stale waiver events.
- [ ] T-092: Add audit event API endpoint.
- [ ] T-093: Add worker log correlation ID.
- [ ] T-094: Add structured API logging.

## Tests

- [x] T-051: Add API smoke tests
- [ ] T-052: Add frontend component smoke tests
- [ ] T-053: Add local Git provider integration tests with a temporary repository.
- [ ] T-054: Add Docker sandbox provider contract tests behind an integration flag.
- [ ] T-055: Add release readiness tests for stale and waiver states.
- [ ] T-056: Add scenario checklist for project creation, feature creation, stale propagation, sandbox run and release prep.
