# ADR-002: Git as source of truth for specifications

## Status

Accepted.

## Context

Specification-driven development requires artifacts to be versioned, reviewed and merged with code.

## Decision

Store specification files in the repository, not only in the database.

## Consequences

Positive:

- Specs are reviewable in PR/MR
- History is preserved
- Works with existing developer workflows
- Avoids vendor lock-in

Negative:

- UI must handle Git conflicts
- Database and Git state may temporarily diverge
