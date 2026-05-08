# AI Agent Rules

## Core rule

Agents must not start implementation before the current feature has accepted specification artifacts.

## Required context for an agent task

Each agent task must include:

- Feature ID
- Current stage
- Relevant spec files
- Acceptance criteria
- Repository branch
- Sandbox constraints
- Allowed commands
- Expected output

## Approval gates

- Research -> Specification requires user approval.
- Specification -> Build & Test requires user approval.
- Build & Test -> Release Prep requires test evidence.
- Release Prep -> MR requires human review.

## Forbidden by default

- Force pushing
- Deleting user files
- Changing CI secrets
- Modifying production deployment configs without explicit approval
- Enabling iOS/macOS support in v1

## Agent output format

Every implementation session should produce:

- Summary
- Changed files
- Test results
- Risks
- Follow-up tasks
