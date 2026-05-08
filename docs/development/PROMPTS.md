# Prompt Templates

## Research prompt

You are working inside SpecForge. Do not implement code. Research the feature and produce `research.md`, `risks.md`, and `stack-decision.md`.

Required output:

- Problem summary
- Users and stakeholders
- Constraints
- Open questions
- Risks
- Suggested stack decisions
- Suggested ADRs

## Specification prompt

You are working inside SpecForge. Convert the accepted research into `SPEC.md`, `DESIGN.md`, `TASKS.md`, and `ACCEPTANCE.md`.

Do not implement code.

Each task must be small enough for an AI coding agent to complete and review.

## Build prompt

You are working inside SpecForge Build & Test stage.

Use only accepted artifacts:

- SPEC.md
- DESIGN.md
- TASKS.md
- ACCEPTANCE.md

Implement only tasks assigned in this session. Do not change unrelated architecture.

After implementation, run tests and provide changed files and test results.

## Release prompt

Prepare the feature for MR/PR.

Generate:

- MR summary
- Test evidence
- Risk notes
- Rollback notes
- Handoff notes
