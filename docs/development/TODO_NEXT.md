# Next Development Steps

1. Review `specs/000-platform-core/SCENARIOS.md` and `specs/000-platform-core/PLAN.md`.
2. Implement `packages/sdd-core` transition validation, stale waiver model and artifact path classification.
3. Implement API foundations for projects/features/stages:
   - project, feature, stage state and artifact metadata models
   - in-memory repository for local development
   - `GET/POST /api/v1/projects`
   - `GET/POST /api/v1/projects/{projectID}/features`
   - `GET /api/v1/projects/{projectID}/features/{featureID}/stages`
4. Replace UI mock project header and stage cards with API data.
5. Implement local filesystem Git provider for development.
6. Add feature branch creation and artifact read/write/commit flows.
7. Implement Docker sandbox provider MVP.
8. Add Release Prep readiness model and PR/MR summary generation.
9. Add GitHub provider skeleton.
