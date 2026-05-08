# ADR-001: Initial technology stack

## Status

Accepted for v1 planning.

## Context

SpecForge needs a friendly web UI, orchestration backend, Git integrations and sandbox lifecycle management.

## Decision

Use:

- Next.js / React / TypeScript for frontend
- Tailwind CSS + shadcn/ui + Radix UI for UI
- Go for API and worker services
- PostgreSQL for persistent data
- Redis or NATS for async coordination
- Docker as first sandbox runtime
- GitHub as first Git provider

## Consequences

Positive:

- Fast MVP
- Clear separation of frontend/backend/runtime
- Good fit for orchestration
- Easy to run locally

Negative:

- Requires custom backend domain model
- Backstage compatibility is future work
