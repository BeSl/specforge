# Development Conventions

## Language

- Product docs: English by default for codebase portability.
- Internal planning may be Russian if the team prefers, but committed specs should be English.

## Branch names

```text
specforge/<feature-id>-<short-name>
```

## File naming

- Markdown artifacts use uppercase names for key stage files: `SPEC.md`, `DESIGN.md`, `TASKS.md`.
- ADR files use numeric prefix: `ADR-001-title.md`.
- Runtime config lives under `.specforge/`.

## Definition of Ready

A feature can enter Build & Test only when:

- Research is done.
- SPEC.md exists.
- DESIGN.md exists.
- TASKS.md exists.
- ACCEPTANCE.md exists.
- No unresolved critical questions remain.

## Definition of Done

A feature is ready for MR/PR when:

- Sandbox ran successfully or failure is documented.
- Tests ran successfully or failures are documented.
- MR summary is generated.
- Stale artifacts are resolved or explicitly waived.

## Code style

Frontend:

- TypeScript strict mode.
- Components are small and composable.
- UI components live in `packages/ui` when reused.

Backend:

- Go modules per app/package where needed.
- Domain logic should not depend on HTTP handlers.
- Provider interfaces belong to domain/application packages.
