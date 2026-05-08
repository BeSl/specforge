# UX Specification

## Core UX principle

SpecForge is not an IDE. It is a development control plane.

The main screen must answer:

- What stage are we in?
- What artifacts exist?
- What changed?
- What is stale?
- What is running?
- What can be safely merged?

## Primary navigation

Left sidebar:

- Overview
- Stages
- Specifications
- Tasks
- Sandbox
- Tests & Quality
- Repositories
- CI/CD
- Environments
- Settings

## Header actions

Every project page includes:

- Current project
- Current branch
- Sync status
- Run Sandbox
- Open Preview
- Create MR
- Sync Repo

## Stage cards

The top of the main workspace shows four stage cards:

1. Research
2. Specification
3. Build & Test
4. Release Prep

Each card shows:

- Status: not started / active / blocked / stale / done
- Required artifacts
- Last update
- Blocking issues

## Specification workspace

The active Specification stage shows:

- Problem Statement
- Functional Requirements
- Non-functional Requirements
- Architecture Decisions
- Acceptance Criteria
- Task Checklist
- Linked Files

## Sandbox panel

Right panel:

- Status: Running / Stopped / Failed
- Runtime provider: Docker / Daytona / future Firecracker
- Environment ID
- CPU/RAM/Disk usage
- Preview URLs
- Terminal output
- Test progress
- Android build/emulator status
- Actions: Restart, Rebuild, Snapshot, Destroy

## Stale artifact behavior

If an earlier artifact changes, later artifacts are marked stale.

Examples:

- research.md changed -> SPEC/DESIGN/TASKS may be stale
- SPEC.md changed -> TASKS/build/test results may be stale
- sandbox.yaml changed -> sandbox runs may be stale

The UI must never silently hide this. Stale state should be visible, but not destructive.

## Platform scope badges

Show clearly:

- Platforms in scope: Web, API, Backend, Android
- Not in scope now: iOS, macOS
