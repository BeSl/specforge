# Stage Model

## Stage 1: Research

Purpose: understand the problem before producing implementation plans.

Inputs:

- User idea
- Existing repository context
- External constraints
- Team preferences

Outputs:

- research.md
- risks.md
- stack-decision.md
- initial ADRs

Exit criteria:

- Problem is clear
- Constraints are listed
- Open questions are known
- Stack proposal is accepted

## Stage 2: Specification

Purpose: define what will be built and how success is verified.

Outputs:

- SPEC.md
- DESIGN.md
- TASKS.md
- ACCEPTANCE.md
- ADR files

Exit criteria:

- Requirements are explicit
- Acceptance criteria are testable
- Tasks are small enough for agents
- Architecture decisions are recorded

## Stage 3: Build & Test

Purpose: implement inside a controlled sandbox.

Outputs:

- code changes
- sandbox-run.md
- test-report.md
- diff summary

Exit criteria:

- App runs in sandbox
- Tests pass or failures are documented
- Diff is reviewable
- No unresolved stale artifacts

## Stage 4: Release Prep

Purpose: prepare result for review and merge.

Outputs:

- MR/PR description
- release-notes.md
- rollback-notes.md
- handoff-notes.md

Exit criteria:

- PR/MR created
- Test evidence attached
- Scope and risks are documented
