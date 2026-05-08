# ACCEPTANCE: SpecForge Platform Core

## Acceptance criteria

- [ ] AC-001: User can see four stage cards.
- [ ] AC-002: User can open specification workspace.
- [ ] AC-003: User can see sandbox panel.
- [ ] AC-004: User can see platform scope badges: Web/API/Android in, iOS/macOS out.
- [ ] AC-005: User can run local Docker Compose dependencies.
- [x] AC-006: API exposes health endpoint.
- [x] AC-007: Stale propagation rules have unit tests.

## Test evidence

| Criterion | Evidence | Status |
|---|---|---|
| AC-001 | UI screenshot / component test | Pending |
| AC-006 | curl /healthz | Done |
| AC-007 | go test or package test | Done |
