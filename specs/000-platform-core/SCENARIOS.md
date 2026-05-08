# SCENARIOS: SpecForge Platform Core

## Primary actors

- Solo developer: drives the full flow from idea to PR using local sandboxes and AI agents.
- Team developer: works inside a repository with existing conventions and needs visible review evidence.
- Tech lead: reviews scope, stale artifacts, test evidence and merge readiness.

## Scenario 1: Create project workspace

Goal: create a tracked SpecForge workspace for an existing repository.

Preconditions:

- User has a local or remote Git repository.
- API and web app are running locally.

Main flow:

1. User creates a project with name, repository URL or local path, default branch and project type.
2. System validates that the repository is reachable.
3. System creates project metadata and initializes `.specforge/project.yaml` when missing.
4. System indexes known spec artifacts and current Git branch.
5. UI opens the project overview with sync status and four stage cards.

Success state:

- Project is visible in the workspace list.
- Repository connection status is visible.
- Stage state is derived from indexed artifacts.

Failures:

- Repository path is not readable: show validation error and keep project draft.
- `.specforge` metadata exists but is invalid: show file-level error and do not overwrite automatically.
- Git working tree has conflicts: show blocked sync state.

## Scenario 2: Create feature workspace

Goal: start a new SDD feature branch with required stage structure.

Preconditions:

- Project exists and repository sync is healthy.
- Default branch is known.

Main flow:

1. User creates a feature with title, short slug and optional initial problem statement.
2. System creates branch `specforge/<feature-id>-<short-name>` from the default branch.
3. System creates `specs/<feature-id>-<short-name>/research.md` from the preset template.
4. System records feature metadata and stage status.
5. UI opens the Research stage.

Success state:

- Feature branch exists.
- Research artifact exists and is editable.
- Specification, Build & Test and Release Prep are pending.

Failures:

- Branch already exists: offer to open existing feature workspace.
- Git write fails: keep feature creation failed with audit event.

## Scenario 3: Complete Research and enter Specification

Goal: move from research notes into implementation-ready specification artifacts.

Preconditions:

- Feature workspace exists.
- Research artifact exists.

Main flow:

1. User edits `research.md`, risks and stack decision notes.
2. System saves artifacts through Git provider and records audit events.
3. User marks Research ready.
4. System validates Research exit criteria.
5. System creates or updates `SPEC.md`, `DESIGN.md`, `TASKS.md` and `ACCEPTANCE.md`.
6. UI marks Specification active.

Success state:

- Research is done.
- Specification stage has required artifacts.
- Git history shows explicit spec commits.

Failures:

- Required research fields are missing: Research remains active with blocking issues.
- Spec generation fails: artifacts remain unchanged and failure is visible.

## Scenario 4: Edit specification and propagate stale state

Goal: make downstream invalidation explicit after an earlier artifact changes.

Preconditions:

- Feature has Specification, Build & Test or Release Prep artifacts.

Main flow:

1. User edits `research.md`, `SPEC.md`, `DESIGN.md`, `TASKS.md` or `.specforge/sandbox.yaml`.
2. System determines artifact kind and change kind.
3. SDD core calculates affected stages.
4. System marks downstream artifacts stale with reason.
5. UI shows stale state on stage cards, artifact rows and merge readiness.
6. User can regenerate, rerun or waive stale items with an explicit reason.

Success state:

- Stale state is visible and non-destructive.
- Later stages cannot be silently considered done while stale items are unresolved.

Failures:

- Unknown artifact type: record change but require manual classification.
- Waive action without reason: reject.

## Scenario 5: Run sandbox and collect evidence

Goal: start an isolated environment and capture run/test evidence.

Preconditions:

- Feature is ready for Build & Test.
- `.specforge/sandbox.yaml` exists or defaults are available.

Main flow:

1. User clicks Run Sandbox.
2. API schedules sandbox creation with the worker.
3. Docker sandbox provider prepares environment from repository and branch.
4. UI shows status, logs, preview endpoints and resource usage.
5. User runs configured test commands.
6. Worker stores `sandbox-run.md`, `test-report.md` and command audit events.

Success state:

- Sandbox is running or completed with visible logs.
- Preview URLs are available when configured.
- Test report is linked to Build & Test stage.

Failures:

- Sandbox build fails: show failed state, logs and rerun/rebuild actions.
- Tests fail: keep test report as evidence and mark Build & Test blocked unless waived.

## Scenario 6: Prepare PR/MR

Goal: produce review-ready merge material.

Preconditions:

- Feature has no unresolved stale artifacts, or stale items are waived.
- Test evidence exists or failures are documented.

Main flow:

1. User opens Release Prep.
2. System gathers SPEC, DESIGN, TASKS, ACCEPTANCE, ADRs, test report, diff summary and known risks.
3. System generates MR/PR description, release notes, rollback notes and handoff notes.
4. User reviews generated content.
5. Git provider creates PR/MR against target branch.

Success state:

- PR/MR exists with links to spec artifacts, tasks, tests and risks.
- Release Prep is marked done.

Failures:

- Missing test evidence: block PR/MR creation unless user records an explicit waiver.
- Git provider fails: keep generated summary and expose retry action.

## Scenario 7: Resume existing feature

Goal: reopen a feature and reconstruct current workflow state from Git plus runtime metadata.

Preconditions:

- Feature branch and artifacts already exist.

Main flow:

1. User opens project and selects a feature branch.
2. System reads Git artifacts and indexed runtime state.
3. System calculates stage completeness, stale state and blocking issues.
4. UI opens the most relevant active or blocked stage.

Success state:

- User sees the same workflow state after restart.
- Missing runtime data does not hide Git-backed artifacts.

Failures:

- Database state is missing: rebuild indexes from Git artifacts where possible.
- Artifact parse fails: show artifact-specific warning and keep raw file accessible.

