# UI Implementation Tasks

Based on the wireframes in `ui_design/` and the specification in `UI_SPECIFICATION.md`.
Tasks are grouped by phase; within each phase they are ordered for sequential execution.

---

## Phase 1 — Design System Migration

Prepares CSS foundation. All subsequent tasks depend on these tokens being available.

- [ ] **D1.1** Define CSS custom properties in `apps/web/src/app/globals.css`:
  `--ink`, `--ink-2`, `--ink-3`, `--ink-4`, `--hairline`, `--hairline-2`,
  `--surface`, `--paper`, `--paper-2`, `--accent`, `--accent-soft`,
  `--done` / `--done-soft`, `--active` / `--active-soft`, `--stale` / `--stale-soft`,
  `--blocked` / `--blocked-soft`, `--sans`, `--mono`
  (Source: `ui_design/styles.css` `:root` block)

- [ ] **D1.2** Import Inter font in `globals.css`:
  `@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');`
  Set `font-family: var(--sans)` on `body`.

- [ ] **D1.3** Create reusable utility classes in `globals.css`:
  - `.sk-box` — 1px hairline border, 12px radius, white background
  - `.sk-box.dashed` — dashed border, transparent background
  - `.sk-pill` — inline-flex, 2px 9px padding, 999px radius, 11px font, 500 weight
  - `.sk-pill.solid` — filled `--ink`
  - `.sk-pill.accent` — filled `--accent`
  - `.sk-btn` — inline-flex, 5px 13px padding, 8px radius, 12px font, 500 weight
  - `.sk-btn.solid` — filled `--ink`
  - `.sk-btn.accent` — filled `--accent`
  - `.sk-btn.ghost` — transparent
  - `.sk-btn.disabled` — muted colors
  - `.sk-input` — 1px hairline, 8px radius, 6px 10px padding, 12px font
  - `.sk-input.focused` — accent border + 3px accent-soft shadow
  - `.sk-textarea` — min-height 70px, top-aligned text

- [ ] **D1.4** Create `.tone-*` classes for status (done/active/stale/blocked/default):
  Each sets `border-color`, `background`, and `color` from the CSS variables.
  (Source: `ui_design/styles.css` `.tone-*` rules)

- [ ] **D1.5** Create `.stage-num` glyph class:
  24×24 circle, centered number, `border: 1px solid currentColor`.
  `.stage-num.solid` — filled `--ink`, white text.

- [ ] **D1.6** Create `.label-tiny`, `.h-display`, `.h-lg`, `.h-md`, `.h-sm`, `.muted`, `.hl` text classes.
  (Source: `ui_design/styles.css` text style rules)

- [ ] **D1.7** Create `.card` base class:
  `background: var(--surface)`, `border: 1px solid var(--hairline)`, `border-radius: 12px`,
  `padding: 14px 16px`.
  Include `.card.paper` (paper-2 bg), `.card.dashed` (dashed border, transparent bg).

- [ ] **D1.8** Create `.wf-line`, `.wf-layout`, `.wf-main`, `.wf-sidebar` layout classes:
  Sidebar: 220px, white bg, `border-right: 1px solid var(--hairline)`, `padding: 20px 16px`.
  Layout: flex row. Main: `flex: 1`, `padding: 20px 24px`.

- [ ] **D1.9** Create `.nav-item` and `.nav-item.active` classes:
  6px 10px padding, 8px radius, 12px font, 500 weight.
  Active: `background: var(--ink)`, white text.

- [ ] **D1.10** Create `.row`, `.col`, `.between`, `.wrap`, `.grow` flex utility classes.

---

## Phase 2 — Component Overhaul

Rewrite existing `page.tsx` components to match the wireframe design system.

- [ ] **C2.1** Rewrite branding header: "SpecForge" at `26px` (`h-lg`), subtitle at `12px` muted.
  (Source: `ui_design/wf-primitives.jsx` `Sidebar` component)

- [ ] **C2.2** Rewrite navigation: 9 items, `.nav-item` styling, mark active item.
  Remove "Environments" item (not in wireframe nav). Nav list: Overview, Stages, Specifications,
  Tasks, Sandbox, Tests & Quality, Repositories, CI/CD, Settings.

- [ ] **C2.3** Rewrite project list: each project is a `.card` with `font-size: 13px` name
  and `font-size: 11px` meta line. Selected project: `background: var(--ink)`, `color: var(--paper)`.
  Empty: `card dashed` centered placeholder. (Source: `wf-primitives.jsx` `Sidebar`)

- [ ] **C2.4** Rewrite Create Project form: `.label-tiny` header, `.sk-input.placeholder` fields,
  `.sk-btn.solid` submit button. (Source: `wf-primitives.jsx` `Sidebar`)

- [ ] **C2.5** Rewrite Header/Card:
  - `.label-tiny` "Current Workspace"
  - Project name: `.h-md` style
  - Meta: muted 12px "branch: {x} · project type: {y}"
  - Action buttons: `.sk-btn.solid` for "Run Sandbox", `.sk-btn` for others
  - Status badges: `.sk-pill` with `.tone-{status}`, `.sk-pill` for stage and artifact count
  (Source: `wf-primitives.jsx` `HeaderCard`)

- [ ] **C2.6** Rewrite StageCards (4-column grid):
  Each card: `.card.tone-{status}`, padding 12px.
  Top row: `.stage-num` + name (`.h-sm`, 14px) + status pill (`.sk-pill`, 10px).
  Body: "{N} artifact(s)", "stale: {N}{ · hint if present}".
  (Source: `wf-primitives.jsx` `StageCard`)

- [ ] **C2.7** Rewrite Problem Statement card:
  `.h-sm` title, content in `font-size: 12px`, `color: var(--ink-2)`.
  Empty state: "Select a feature or create one to start the Research stage."
  (Source: `wf-flow.jsx` all screens' Problem Statement section)

- [ ] **C2.8** Rewrite Create Feature form:
  `.h-sm` title, `.sk-input` fields, `.sk-textarea` for problem statement.
  **Accent state** (when feature is the next required step):
  `border-color: var(--accent)`, `box-shadow: 0 0 0 2px var(--accent-soft)`,
  title text `color: var(--accent)`, submit button `.sk-btn.accent`.
  (Source: `wf-flow.jsx` `Flow3_ProjectNoFeatures`)

- [ ] **C2.9** Create `ArtifactRow` component:
  `.card` with `border: 1.5px solid var(--ink-3)`, 8px 12px padding.
  Path: `font-size: 12px`, `font-weight: 700`.
  Kind line: `font-size: 11px`, muted, with optional stale hint.
  (Source: `wf-primitives.jsx` `ArtifactRow`)

- [ ] **C2.10** Create `EmptyBox` component:
  `.card.dashed`, centered, muted text. Min-height 60px (configurable).
  (Source: `wf-primitives.jsx` `EmptyBox`)

- [ ] **C2.11** Create `Banner` component:
  `.card` with tone, 8px 14px padding, 13px font. `kind=error` → `tone-blocked`,
  `kind=notice` → `tone-done`. (Source: `wf-primitives.jsx` `Banner`)

- [ ] **C2.12** Rewrite artifact section cards (Spec Workspace, ADRs, Research, Build & Test, Release):
  Use `.h-sm` titles, `ArtifactRow` for items, `EmptyBox` for empty states.
  Sub-grids: 2-column (spec + ADRs), 3-column (research + build_test + release).
  (Source: `wf-flow.jsx` `Flow4_FeatureSandbox`)

- [ ] **C2.13** Rewrite Sandbox panel (right aside, default variant):
  - Title row: "Sandbox" (`.h-sm`) + status `.sk-pill.tone-active`
  - Metadata: 11px, `var(--ink-2)`. Resource usage wrapped in `.hl`
  - Button row: `.sk-btn` variants with `.solid`, emerald for "Run Tests", rose for "Destroy"
  - Inline command input: `.sk-input` + `.sk-btn.solid` "Run"
  - Logs section: `.label-tiny` "LOGS", `.card.paper` with monospace text, 10px font
  (Source: `wf-flow.jsx` `Flow4_FeatureSandbox` right aside)

  **Accent border when active**: `border-width: 2px`, `border-color: var(--accent)`.
  (Source: `wf-sandbox.jsx` `SandboxA_RightAside`)

- [ ] **C2.14** Rewrite Feature List card:
  Each feature as a `.card` (selected → `background: var(--ink)`).
  Title: 13px 700 weight. Branch: 11px opacity 0.75.
  Empty: `.card.dashed`. (Source: `wf-flow.jsx` sidebar project list pattern)

- [ ] **C2.15** Rewrite Repository Sync card:
  Metadata rows in muted 12px. Diff summary box as `.card.paper` with 10px monospace font.

- [ ] **C2.16** Add Preview URLs section inside Sandbox panel:
  `.label-tiny` "PREVIEW URLS", each URL as clickable `.card` with name and URL.
  Empty: `EmptyBox` "No preview URLs yet."
  (Source: current `page.tsx` Preview URLs section — to keep)

- [ ] **C2.17** Add Evidence section inside Sandbox panel:
  `.label-tiny` "EVIDENCE", each file as `.card` with path and content.
  (Source: current `page.tsx` Evidence section — to keep)

---

## Phase 3 — Flow Screen States

Wireframe-specific screen compositions using the components from Phase 2.

- [x] **F3.1** Implement **Screen 01 — Empty First-Run** (`Flow1_EmptyFirstRun`):
  - Sidebar with empty project list ("No projects yet.")
  - Header: "— no project selected —" in `.h-md muted`
  - All 4 stage cards in `default` state, 0 artifacts
  - Problem Statement in empty text
  - Create Feature form with disabled/placeholder state
  - All CTAs disabled except sidebar Create Project

- [x] **F3.2** Implement **Screen 02 — Create Project** (`Flow2_CreateProject`):
  - Sidebar: "Overview" active in nav, form filled with example values
  - Main: centered prompt "Pick a project, or create one →" in `.h-lg muted`
  - API hint text: "On submit we POST /api/v1/projects..."
  - Submit button: accent color "Create →"

- [x] **F3.3** Implement **Screen 03 — Project, No Features** (`Flow3_ProjectNoFeatures`):
  - Sidebar: one project selected, "Stages" active in nav
  - Header with project name "orbital-billing", type "web"
  - Green Banner: "✓ Project created. Add a feature..."
  - All stages default, 0 artifacts
  - Problem Statement in empty text
  - Create Feature form with **accent ring** (highlighted)
  - `EmptyBox` "No spec artifacts yet."

- [x] **F3.4** Implement **Screen 04 — Feature + Sandbox Running** (`Flow4_FeatureSandbox`):
  - Sidebar: two projects (one selected)
  - Header: feature status "active", stage "build_test", 14 artifacts
  - Green Banner: "✓ Sandbox running · preview ready at..."
  - Stage cards with real data (research=done, spec=done+1stale, build=active, release=default)
  - Problem Statement with real text about pricing tiers
  - Spec Workspace: 2 artifacts (1 stale: "schema updated")
  - ADRs: 1 artifact
  - Research: 1 artifact
  - Build & Test: 2 artifacts
  - Release Prep: EmptyBox "No MR summary yet."
  - Sandbox panel: status "running", resource usage highlighted, full button row, logs

---

## Phase 4 — LLM Chat (v1.1)

- [ ] **L4.1** Create `ChatAvatar` component (wf-chat.jsx):
  22px circle, "SF" (assistant) or "JR" (user) initial.
  Assistant: `background: var(--ink)`, white text.

- [ ] **L4.2** Create `ChatMessage` component (wf-chat.jsx):
  Flex row: avatar + bubble. Meta line with name + optional time.
  Assistant text: `color: var(--ink)`. User text: `color: var(--ink-2)`.

- [ ] **L4.3** Create `ChatArtifact` component (wf-chat.jsx):
  Embedded file card: header (path + kind), body (monospace, 10.5px, diff lines with `.add`/`.rem`).

- [ ] **L4.4** Create `ChatActions` component (wf-chat.jsx):
  Row of `.chat-chip` items. `.primary` → accent bg, `.ghost` → transparent.

- [ ] **L4.5** Create `ChatComposer` component (wf-chat.jsx):
  Context chips strip (`.chat-ctx`) + input row (`.chat-composer`).
  Send button: 32×32, `--accent` bg, "↑" arrow.

- [ ] **L4.6** Implement **ChatA_RightRail** layout:
  Main content split into `1fr 380px`. Left: spec content. Right: `.chat` panel.
  Chat has head (title "Assistant" + scope subtitle + status pill), scrollable body, composer with context chips.

- [ ] **L4.7** Implement **ChatB_CommandBar** layout:
  Persistent bar at bottom: `.card` with ⌘K pill, context chips, inline input, send button.
  Thread expands as chat popover above the bar.

- [ ] **L4.8** Implement **ChatC_StageThreads** layout:
  Each stage card is expandable with embedded thread.
  Collapsed: shows preview text. Expanded: shows messages + composer.
  Stage status tone applies to the whole card.

---

## Phase 5 — Alternative Visualizations (v1.2+)

- [ ] **V5.1** Implement **StageB_Pipeline**:
  Horizontal flex layout with SVG arrow connectors between stage cards.
  Progress strip below with colored segments matching completed + active stages.
  Percentage readout: "~75% complete".

- [ ] **V5.2** Implement **StageC_Timeline**:
  Vertical layout with left rail (line + numbered circles). Each stage:
  card with status, timestamp ("completed 2d ago"), artifact count.

- [ ] **V5.3** Implement **StageD_SubwayMap**:
  SVG rail with station circles. Artifacts branch off as labels above/below the line.
  Progress overlay on the rail up to "active" stage.

- [ ] **V5.4** Implement **SandboxB_BottomDrawer**:
  Full-width collapsible strip. Header: collapse toggle + status + action buttons.
  Expanded: 2-column (logs + resource usage).

- [ ] **V5.5** Implement **SandboxC_FloatingHud**:
  Collapsed: 56px orb with "SB" + status text, `--ink` bg.
  Expanded: floating panel with controls, metadata, close button.

- [ ] **V5.6** Implement **StatusB_SymbolChips**:
  Cards with large glyph (✓/●/~/✕), per-stage progress hatching,
  artifact and stale count pills.

- [ ] **V5.7** Implement **StatusC_HealthDashboard**:
  Cards with progress bars, stale tick marks, blocking flags, percentage readout.

---

## Phase 6 — Polish & QA

- [ ] **Q6.1** Verify all `.tone-*` classes are applied to cards, pills, and badges consistently.
- [ ] **Q6.2** Verify empty states across all components (no project, no features, no artifacts, no sandbox, no logs).
- [ ] **Q6.3** Verify button disabled states gate correctly on data presence.
- [ ] **Q6.4** Verify responsive behavior at `lg` and `xl` breakpoints.
- [ ] **Q6.5** Verify stage card status tone transitions when feature data changes.
- [ ] **Q6.6** Verify banner shows only one at a time (error XOR notice).
- [ ] **Q6.7** Check color contrast for all status tones against white and paper backgrounds.
