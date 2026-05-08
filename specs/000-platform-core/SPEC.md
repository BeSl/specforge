# SPEC: SpecForge Platform Core

## Summary

Build the first version of SpecForge: a web control plane for SDD workflow, Git-backed specifications and isolated sandbox execution.

## Goals

- Provide stage-based workflow: Research, Specification, Build & Test, Release Prep.
- Store specification artifacts in Git.
- Show stale downstream artifacts when earlier artifacts change.
- Provide sandbox lifecycle UI.
- Support Web/API/backend projects.
- Support Android build/test lane.
- Exclude iOS/macOS from v1.

## Non-goals

- Replace VS Code/JetBrains.
- Provide hardened public multi-tenant runtime in v1.
- Support iOS/macOS runtime in v1.
- Build a proprietary closed workflow format.

## Functional requirements

- FR-001: User can create a project workspace.
- FR-002: User can connect a Git repository.
- FR-003: User can create a feature workspace.
- FR-004: User can navigate four development stages.
- FR-005: User can edit and commit spec artifacts.
- FR-006: System marks downstream artifacts stale after earlier-stage changes.
- FR-007: User can start, stop and rebuild a sandbox.
- FR-008: User can see logs and preview URLs.
- FR-009: User can run test commands.
- FR-010: User can prepare a PR/MR summary.

## Non-functional requirements

- NFR-001: Local deployment must run with Docker Compose.
- NFR-002: UI must remain responsive with large logs.
- NFR-003: Sandbox commands must be auditable.
- NFR-004: Git operations must be explicit and visible.

## Platform scope

In scope:

- Web
- API
- Backend services
- Android build/test

Out of scope:

- iOS runtime
- macOS runtime
