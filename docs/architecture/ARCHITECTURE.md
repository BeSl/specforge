# Architecture

## System role

SpecForge is a control plane for specification-driven software delivery.

It coordinates:

- stage workflow
- specification artifacts
- Git operations
- sandbox lifecycle
- test execution
- AI agent sessions
- MR/PR preparation

## High-level components

```text
Web UI
  -> API service
      -> PostgreSQL
      -> Redis/NATS
      -> Git providers
      -> Sandbox providers
      -> SDD engine
  -> Worker service
      -> async jobs
      -> sandbox commands
      -> test execution
      -> artifact generation
```

## Applications

### apps/web

Next.js frontend.

Responsibilities:

- project workspace
- stage navigation
- specification editor
- task board
- sandbox panel
- test result view
- PR/MR preparation view

### apps/api

Go API service.

Responsibilities:

- REST API
- auth/session later
- project model
- feature/stage model
- artifact metadata
- Git integration
- sandbox integration
- audit log

### apps/worker

Async job executor.

Responsibilities:

- clone repository
- run sandbox commands
- sync artifacts
- collect logs
- run tests
- generate summaries

## Packages

### packages/sdd-core

Contains stage model, stale propagation rules and artifact schemas.

### packages/git-providers

Abstracts GitHub/GitLab operations.

### packages/sandbox-providers

Abstracts Docker/Daytona/runtime providers.

## Key decisions

- Git is source of truth for specs.
- PostgreSQL stores state and indexes.
- Sandbox abstraction is provider-based.
- Docker is first provider.
- Daytona is second provider.
- iOS/macOS are not part of v1.
