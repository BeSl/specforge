# Git Flow

## Source of truth

Git stores specification artifacts and code changes.

The database stores runtime state, indexes, statuses, audit events and integration metadata.

## Branch model

Default branch:

- main

Feature branches:

- specforge/<feature-id>-<short-name>

Example:

```text
specforge/001-payment-flow
```

## Commit conventions

Specification commits:

```text
spec: add payment flow research
spec: update acceptance criteria for payment flow
adr: choose PostgreSQL for primary datastore
```

Implementation commits:

```text
feat: implement payment intent API
fix: handle idempotency key conflict
```

Test commits:

```text
test: add payment routing tests
```

## PR/MR requirements

A PR/MR should include:

- Link to SPEC.md
- Summary of architecture decisions
- Task checklist
- Test results
- Known risks
- Rollback notes
