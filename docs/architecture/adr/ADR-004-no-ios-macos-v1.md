# ADR-004: Exclude iOS and macOS runtime from v1

## Status

Accepted.

## Context

iOS/macOS development requires Apple tooling, licensing, hardware constraints and simulator runtime support.

## Decision

Do not support iOS and macOS runtime in v1.

Supported in v1:

- Web
- API
- Backend services
- Android build/test lane

## Consequences

Positive:

- Faster MVP
- Lower infrastructure complexity
- Clearer sandbox model

Negative:

- No Apple platform support initially
