# UI Implementation Specification

Based on the wireframe design in `ui_design/`. This document describes the target UI as designed,
covering design system, layout, components and behavioral requirements for each screen.

---

## 1. Overview

The wireframe set explores **5 themes** across multiple variations. One variation per theme is
designated the **spec default** — these compose the primary implementation target:

| Theme | Default | Alternatives |
|---|---|---|
| Full flow | 4 screens (empty → project → feature → sandbox) | — |
| Stage visualization | **A · 4-column grid** | B · pipeline, C · timeline, D · subway map |
| Sandbox placement | **A · right aside** (420px) | B · bottom drawer, C · floating HUD |
| Chat placement | **A · right rail** (380px) | B · command bar, C · stage threads |
| Status communication | **A · color tones** | B · glyph + chips, C · health dashboard |

### 1.1 Replaced/Deprecated from current implementation

- Sidebar width: **290px → 220px**
- Nav items: "Environments" removed from the spec-level nav (9 items remain)
- Card border-radius: `rounded-2xl` (1rem) → `12px`
- Status colors: Tailwind slate/emerald/amber/rose → Apple-style CSS custom properties
- Font: system-ui → **Inter** for UI, SF Mono family for code

---

## 2. Design System

### 2.1 CSS Custom Properties (Apple-style)

Defined in `ui_design/styles.css` and must be ported into the app.

```css
:root {
  --ink:       #1d1d1f;
  --ink-2:     #424245;
  --ink-3:     #6e6e73;
  --ink-4:     #86868b;
  --hairline:  #d2d2d7;
  --hairline-2:#e5e5ea;
  --surface:   #ffffff;
  --paper:     #fbfbfd;
  --paper-2:   #f5f5f7;

  --accent:      #0071e3;
  --accent-soft: #e8f1fc;

  --done:        #1f6f43;
  --done-soft:   #e6f3ec;
  --active:      #0071e3;
  --active-soft: #e8f1fc;
  --stale:       #a06a18;
  --stale-soft:  #fbf2e0;
  --blocked:     #b3261e;
  --blocked-soft:#fbe9e7;

  --sans: 'Inter', -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text",
          "Helvetica Neue", Helvetica, Arial, sans-serif;
  --mono: ui-monospace, "SF Mono", Menlo, Consolas, "Roboto Mono", monospace;
}
```

### 2.2 Typography

| Token | Usage | Size | Weight | Letter-spacing |
|---|---|---|---|---|
| `.h-display` | Hero / page title | 26–28px | 600 | -0.02em |
| `.h-lg` | Section title (project name) | 22px | 600 | -0.022em |
| `.h-md` | Card title (workspace) | 17px | 600 | -0.018em |
| `.h-sm` | Small heading | 13px | 600 | -0.005em |
| `.label-tiny` | Label over fields | 10px | 500 | 0.08em, uppercase |
| `.muted` | Secondary text | any | 400 | normal |

### 2.3 Spacing & Radius

- Card border-radius: **12px**
- Button border-radius: **8px**
- Input border-radius: **8px**
- Pill/chip border-radius: **999px**
- Sidebar width: **220px**
- Right aside width: **300–320px** (content area), **420px** (spec default for sandbox)
- Card padding: **14px 16px**
- Section gap: **20px** vertical

### 2.4 Status Tone Classes

Used on cards, pills, and badges:

- `.tone-done` — `border-color: rgba(31,111,67,0.30)`, `background: var(--done-soft)`, `color: var(--done)`
- `.tone-active` — `border-color: rgba(0,113,227,0.30)`, `background: var(--active-soft)`, `color: var(--active)`
- `.tone-stale` — `border-color: rgba(160,106,24,0.30)`, `background: var(--stale-soft)`, `color: var(--stale)`
- `.tone-blocked` — `border-color: rgba(179,38,30,0.30)`, `background: var(--blocked-soft)`, `color: var(--blocked)`
- `.tone-default` — `border-color: var(--hairline)`, `background: var(--surface)`, `color: var(--ink-2)`

### 2.5 Button Variants

- `.sk-btn` — outlined (1px hairline, 8px radius, 12px font, 5px 13px padding)
- `.sk-btn.solid` — filled with `--ink`
- `.sk-btn.accent` — filled with `--accent`
- `.sk-btn.ghost` — transparent background
- `.sk-btn.disabled` — muted (ink-4 / hairline-2 / paper-2)

### 2.6 Stage Number Glyph

A 24×24 circle with a number (1–4), used on every stage card:

- `.stage-num` — `border-radius: 50%`, `border: 1px solid currentColor`, flex centered
- `.stage-num.solid` — filled with `--ink`, white text

---

## 3. Screen-by-Screen Specification

### 3.1 Screen 01 — Empty First-Run (`Flow1_EmptyFirstRun`)

**Purpose**: Shown when no projects exist. All CTAs are disabled or show "no data" placeholders.

**Layout**:
- Sidebar (220px): brand, full nav, empty project list ("No projects yet." dashed card), create project form (all inputs in placeholder state)
- Main content: Header card → "— no project selected —" with muted subtitle
- Stage cards: 4-column grid, all in `default/not started` state with 0 artifacts
- Below stages: 2-column layout (1fr + 320px)
  - Left: "Problem Statement" card with muted "Select a feature or create one..."
  - Right: "Create Feature" form, all inputs placeholder, button `solid disabled`

**Key behaviors**:
- Create button in sidebar is NOT disabled (the only available action)
- "Create Project" form is the only functional element on screen
- All other forms and buttons are inert until a project is created

### 3.2 Screen 02 — Create Project (`Flow2_CreateProject`)

**Purpose**: User fills the form in the sidebar. Main area shows a prompt to pick or create a project.

**Layout**:
- Sidebar: brand, nav (with "Overview" active), "Create Project" form with filled fields and accent-colored submit button
- Main: large centered prompt "Pick a project, or create one →" with API hint text below, on `paper` background card

**Key behaviors**:
- Form fields show filled state (e.g., "orbital-billing", repo URL, "main", "web")
- Submit button: `sk-btn solid` with `--accent` color + "Create →" label
- On submit: POST to `/api/v1/projects`, auto-select new project, clear sandbox

### 3.3 Screen 03 — Project, No Features (`Flow3_ProjectNoFeatures`)

**Purpose**: Project exists but has no features. Green notice banner confirms creation.

**Layout**:
- Sidebar: brand, nav (with "Stages" active), project list with one selected project ("orbital-billing · main · 0 features")
- Header: project name, branch, type, feature status "default", stage "—", artifacts 0
- Notice banner: "✓ Project created. Add a feature to start the Research stage."
- Stage cards: 4-column grid, all default
- Content area: 2-column (1fr + 300px)
  - Left: "Problem Statement" card + "No spec artifacts yet." empty box
  - Right: "Create Feature" form with **accent ring** (`border-color: var(--accent)`, `box-shadow: 0 0 0 2px var(--accent-soft)`)

**Key behaviors**:
- Create Feature form is highlighted with accent ring to draw focus
- Notice banner auto-dismisses on next user action or after a timeout

### 3.4 Screen 04 — Feature + Sandbox Running (`Flow4_FeatureSandbox`)

**Purpose**: Full working state with a feature in progress and sandbox active.

**Layout**:
- Sidebar: two projects listed (1 selected, 1 not)
- Header: feature status "active", stage "build_test", 14 artifacts
- Notice banner: "✓ Sandbox running · preview ready..."
- Stage cards — real data:
  - research: **done** (3 artifacts, 0 stale)
  - specification: **done** (5 artifacts, 1 stale — hint: "schema updated")
  - build_test: **active** (4 artifacts, 0 stale)
  - release_prep: **default** (0 artifacts, 0 stale)
- Content area: 2-column (1fr + 300px)
  - Left column:
    - Problem Statement with real text
    - 2-column sub-grid: "Spec Workspace" (2 artifacts, 1 stale) + "ADRs" (1 artifact)
    - 3-column sub-grid: "Research" (1 artifact), "Build & Test" (2 artifacts), "Release Prep" (empty)
  - Right aside ("Sandbox Panel"):
    - Header: "Sandbox" + status pill "running" (tone-active)
    - Metadata: runtime, branch, resource usage (highlighted)
    - Button row: Create, Start, Stop, Rebuild, Run Tests (emerald outline), Destroy (rose outline)
    - Inline command input + Run button
    - "Logs" section: monospace card with stdout/stderr lines

**Key behaviors**:
- Sandbox buttons gate on state (Stop/Run only when running)
- Stale artifacts show reason hint: "stale: schema updated"
- Resource usage is highlighted (`hl` class)
- Logs use monospace font

---

## 4. Component Inventory

### 4.1 Shared Primitives

| Component | File | Props | Description |
|---|---|---|---|
| `Arrow` | wf-primitives | d, label, labelXY, style | SVG arrow annotation |
| `Note` | wf-primitives | style, children, rot | Sticky-note annotation (bg) |
| `Marker` | wf-primitives | style, children, rot | No-bg annotation |
| `StageCard` | wf-primitives | name, status, artifacts, stale, hint, num | 4-column stage card |
| `Sidebar` | wf-primitives | active, projects, onlyProjects | Left nav panel |
| `HeaderCard` | wf-primitives | project, branch, type, featureStatus, stage, artifacts | Workspace header |
| `Banner` | wf-primitives | kind, children | Notice/error banner |
| `ArtifactRow` | wf-primitives | path, kind, stale | File artifact link |
| `EmptyBox` | wf-primitives | children, height | Dashed empty placeholder |

### 4.2 Stage Variants (non-default)

| Variant | Component | Description |
|---|---|---|
| B · Pipeline | `StageB_Pipeline` | Horizontal flow with SVG arrows between cards, progress strip below |
| C · Timeline | `StageC_Timeline` | Vertical layout with timestamp per stage, connected by a line |
| D · Subway Map | `StageD_SubwayMap` | Single horizontal rail with artifact branches, station circles |

### 4.3 Sandbox Variants (non-default)

| Variant | Component | Description |
|---|---|---|
| A · Right Aside (default) | `SandboxA_RightAside` | Fixed column beside spec content, accent border |
| B · Bottom Drawer | `SandboxB_BottomDrawer` | Full-width collapsible bottom strip with drawer toggle |
| C · Floating HUD | `SandboxC_FloatingHud` | Movable orb (collapsed) → panel (expanded), out of the way |

### 4.4 Chat Variants

| Variant | Component | Description |
|---|---|---|
| A · Right Rail (default) | `ChatA_RightRail` | 380px right column, chat beside spec content. Context chips show auto-attached files |
| B · Command Bar | `ChatB_CommandBar` | ⌘K persistent bar at bottom. Thread expands as popover above it |
| C · Stage Threads | `ChatC_StageThreads` | One thread section per stage. Conversation woven into stage cards |

### 4.5 Chat Building Blocks

| Component | Description |
|---|---|
| `ChatAvatar` | 22px circle with "SF" or "JR" initial, assistant has --ink background |
| `ChatMessage` | Message row: avatar + bubble with meta line (name, time) |
| `ChatArtifact` | Embedded file card: path+kind header + monospace diff body with add/rem lines |
| `ChatActions` | Row of action chips (primary/accent, default, ghost) |
| `ChatComposer` | Input row with context chips strip, text input, send button |
| `SpecThreadMessages` | Example thread content used across all chat variants |

### 4.6 Status Variants (non-default)

| Variant | Component | Description |
|---|---|---|
| B · Glyph + Chips | `StatusB_SymbolChips` | Per-stage card with large symbol glyph (✓/●/~/✕), progress hatching, pill counts |
| C · Health Dashboard | `StatusC_HealthDash` | Per-stage: filled progress bar, stale tick marks, blocking flag, % readout |

---

## 5. Implementation Priority

**Phase 1 — Design system migration** (prerequisite)
1. Define CSS custom properties in `globals.css` (or a new `design-tokens.css`)
2. Import Inter font
3. Create reusable `.sk-*` utility classes (`.sk-btn`, `.sk-pill`, `.sk-input`, `.sk-box`, `.card`)
4. Create `.tone-*` status classes
5. Create `.stage-num` glyph class

**Phase 2 — Component overhaul** (matches wireframe defaults)
1. Rewrite `StageCard` with stage number glyph + tone classes
2. Update `Sidebar` to 220px, new nav styling
3. Update `HeaderCard` to new design system
4. Update all form inputs and buttons to `.sk-*` classes
5. Update Sandbox panel with accent border when active and monospace logs
6. Add artifact row styling with stale hints

**Phase 3 — Flow screens**
1. Implement empty state (Screen 01)
2. Implement project creation flow (Screen 02)
3. Implement project-without-features state with accent-ring form (Screen 03)
4. Implement full feature+sandbox state (Screen 04)

**Phase 4 — Chat** (optional, v1.1)
1. Implement `ChatMessage`, `ChatAvatar`, `ChatArtifact`, `ChatActions`, `ChatComposer` primitives
2. Implement `ChatA_RightRail` layout
3. Implement `ChatB_CommandBar` layout
4. Implement `ChatC_StageThreads` layout

**Phase 5 — Alternative visualizations** (optional, v1.2+)
1. Pipeline stage viz
2. Timeline stage viz
3. Subway map stage viz
4. Bottom drawer sandbox
5. Floating HUD sandbox
6. Glyph + chips status
7. Health dashboard status
