# Research: SpecForge Platform Core

## Problem

AI-first development lacks a friendly control plane that enforces specification-driven delivery, isolated execution, test evidence and Git-based review.

## Users

- Solo AI-first developer
- Small engineering team
- Platform engineer
- Tech lead

## Constraints

- v1 excludes iOS/macOS runtime.
- v1 must support Web/API/backend projects.
- Android support starts with build/test lane.
- Git must remain source of truth for artifacts.
- Sandbox must be isolated and reproducible.

## Open questions

- [ ] GitHub App or OAuth App for first integration?
- [ ] Use Redis or NATS for first job queue?
- [ ] Docker-only MVP or Daytona from the start?
- [ ] How much code editing should be inside UI?

## Risks

| Risk | Impact | Mitigation |
|---|---:|---|
| Building too much IDE functionality | High | Keep product as control plane |
| Sandbox security complexity | High | Start local/self-hosted, harden later |
| Git conflicts in spec files | Medium | Show conflicts and require user resolution |
| Agent changes unrelated files | High | Restrict task scope and show diff |

## Recommendation

Start with Next.js UI, Go API/worker, PostgreSQL, Docker sandbox provider and GitHub provider.
