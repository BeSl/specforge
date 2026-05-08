# ADR-005: Stale artifact propagation

## Status

Proposed.

## Context

When earlier-stage artifacts change, downstream artifacts may no longer be valid.

## Decision

Implement stale propagation rules:

- Research changes can stale Specification, Build & Test and Release Prep.
- Specification changes can stale Build & Test and Release Prep.
- Sandbox configuration changes can stale Sandbox runs and Test results.
- Code changes can stale Test results and Release Prep.

## Consequences

The UI must show stale state clearly and offer regeneration or rerun actions.
