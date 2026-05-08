# Product Charter

## Product name

SpecForge

## One-line description

SpecForge is an AI-first Spec-Driven Development control plane with Git-backed specifications and isolated development sandboxes.

## Problem

AI coding tools can generate code quickly, but teams often lose control over research, requirements, architecture decisions, tests, deployment readiness and review evidence.

## Product thesis

The future of development is not only faster code generation. It is controlled, specification-driven delivery where every AI action is anchored to explicit artifacts and reproducible environments.

## Target users

- Solo developer using AI agents
- Small engineering team
- Internal platform team
- Product/engineering lead who wants traceability from idea to merge request

## v1 scope

- Project workspace
- Stage-based SDD workflow
- Git-backed markdown artifacts
- GitHub integration
- Docker-based sandbox
- Web/API/backend preview
- Android build/test lane
- MR preparation flow

## Explicitly out of scope for v1

- iOS runtime
- macOS runtime
- Full IDE replacement
- Enterprise multi-tenant cloud hardening
- Proprietary marketplace

## Success criteria

- A user can connect a repository.
- A user can create a feature workspace.
- A user can complete Research and Specification artifacts.
- A user can run the project in an isolated sandbox.
- A user can run tests and see results.
- A user can create a GitHub PR/MR with generated summary.
