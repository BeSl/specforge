# SpecForge UI Description

This document is a structured textual description of the SpecForge user interface. It is designed to be consumed by a UI-generation model to produce a pixel-accurate implementation. Every section describes layout, styling, behavior, and states in explicit terms.

---

## 1. Design System

### 1.1 Color Palette

- Background: `slate-50` (`#f8fafc`)
- Card surfaces: white (`#ffffff`) with `slate-200` (`#e2e8f0`) borders
- Primary text: `slate-950` (`#020617`)
- Secondary text: `slate-500` (`#64748b`) and `slate-600` (`#475569`)
- Accent / active: `slate-900` (`#0f172a`) — used for selected items, buttons, active navigation
- Border radius: `xl` (0.75rem) for cards, `2xl` (1rem) for large containers, `full` for badges
- Shadows: `shadow-sm` on cards (subtle)
- Status colors:
  - **done / running**: emerald (`border-emerald-200 bg-emerald-50 text-emerald-800`)
  - **active**: blue (`border-blue-600 bg-blue-50 text-blue-900`)
  - **stale**: amber (`border-amber-300 bg-amber-50 text-amber-900`)
  - **blocked**: rose (`border-rose-300 bg-rose-50 text-rose-900`)
  - **default / not started**: slate (`border-slate-200 bg-white text-slate-700`)
- Error banners: `border-rose-200 bg-rose-50 text-rose-800`
- Success/notice banners: `border-emerald-200 bg-emerald-50 text-emerald-800`

### 1.2 Typography

- Primary font: system-ui / sans-serif via Tailwind default stack
- Headings: `font-semibold tracking-tight` at `text-xl` or `text-2xl`
- Section labels: `text-xs font-medium uppercase tracking-[0.16em] text-slate-500`
- Body: `text-sm` at `text-slate-600` or `text-slate-900`
- Code/monospace: not used in UI, config files reference code blocks

### 1.3 Icons

- No icon library is used. Navigation items are plain text labels.
- Status is communicated via colored backgrounds and text, never via icons.

---

## 2. Overall Layout

The application uses a two-column grid layout: `grid-cols-[290px_1fr]`.

```
┌──────────────────────────────────────────────────────────┐
│  ┌──────────┐  ┌────────────────────────────────────────┐│
│  │          │  │                                        ││
│  │  SIDEBAR │  │           MAIN CONTENT                ││
│  │  290px   │  │                                        ││
│  │          │  │                                        ││
│  └──────────┘  └────────────────────────────────────────┘│
└──────────────────────────────────────────────────────────┘
```

At `lg` breakpoint, a nested grid `lg:grid-cols-4` is used for stage cards. At `xl` breakpoint, the main area splits into `grid-cols-[1fr_420px]` for the content panel and the right aside panel.

---

## 3. Sidebar (Left Panel)

Fixed-width 290px panel, white background, `border-r border-slate-200`. Contains four vertical sections separated by `border-t border-slate-200 pt-6` dividers.

### 3.1 Brand Header

- **SpecForge** — `text-xl font-semibold tracking-tight`, text color `slate-950`
- Subtitle — `text-sm text-slate-500`: "AI-first SDD control plane"
- 32px bottom margin (`mb-8`)

### 3.2 Navigation

9 items in a vertical stack (`space-y-2`):

`Overview`, `Stages`, `Specifications`, `Tasks`, `Sandbox`, `Tests & Quality`, `Repositories`, `CI/CD`, `Settings`

- Each item: `rounded-xl px-4 py-3 text-sm`
- **Active item** (only "Stages" starts as active): `bg-slate-900 text-white`
- **Inactive items**: `text-slate-700 hover:bg-slate-100`

### 3.3 Projects List

Label: "PROJECTS" in uppercase tracking style.

Each project card is a full-width button (`block w-full rounded-xl border px-4 py-3 text-left transition`):

- **Selected state**: `border-slate-900 bg-slate-900 text-white`
- **Default state**: `border-slate-200 bg-white hover:border-slate-400`
- Content: project name (`font-medium`) + secondary line with branch and feature count (`mt-1 text-xs opacity-80`)

Empty state: dashed border box with "No projects yet."

### 3.4 Create Project Form

Label: "CREATE PROJECT" in uppercase tracking style.

Four inputs:
1. **Project name** — text input, `rounded-xl border border-slate-200 px-3 py-2 text-sm`, `focus:border-slate-900`
2. **Repository URL** — same style
3. **Default branch** (half-width, `grid grid-cols-2 gap-2`) — placeholder "main"
4. **Project type** (half-width) — placeholder "web"

Submit button: `w-full rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white`

---

## 4. Main Content Area

Padded with `p-6`, `space-y-6`.

### 4.1 Header Card

Rounded-2xl white card with `shadow-sm`.

**Left side**:
- Label: "CURRENT WORKSPACE" in uppercase tracking
- Project name: `text-2xl font-semibold tracking-tight`
- Meta line: `branch: {branch} · project type: {type}` — `text-sm text-slate-500`

**Right side** (flex row, wraps on small screens):
- "Run Sandbox" — filled button `bg-slate-900 text-white`
- "Open Preview" — outlined button `border border-slate-200`
- "Create MR" — outlined button `border border-slate-200`

**Status badges** (below the flex row):
- Feature status badge: `rounded-full px-3 py-1 font-medium` with status tone coloring
- Current stage badge: `rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-700`
- Artifact count badge: same style

### 4.2 Notification Banners

Inserted between the header and the stage cards. Only one visible at a time.

- **Error**: `rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800`
- **Notice**: `rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800`

### 4.3 Stage Cards (4-column grid)

`grid gap-4 lg:grid-cols-4`

Four cards always visible. If data exists, real `StageState` objects are rendered. If no feature is selected, fallback cards with status "not started" and name matching the four stages are shown.

Each card: `rounded-2xl border p-5 shadow-sm` with dynamic border/background/text tones based on status.

**Card structure**:
- Header row: stage name (`font-semibold`) + status badge (`rounded-full px-2.5 py-1 text-xs font-medium`)
- Body row 1: "{N} artifact(s)" (`text-sm opacity-90`)
- Body row 2: "stale: {N}" with optional reason
- Footer: required artifacts list and blocking issues (`text-xs opacity-80`)

**Stage names**: `research`, `specification`, `build_test`, `release_prep`

**Status tones** switch border, background, and text colors:
- `done` → emerald scheme
- `active` → blue scheme
- `stale` → amber scheme
- `blocked` → rose scheme
- default → slate scheme

### 4.4 Two-Column Content Section (below stages)

`grid gap-6 xl:grid-cols-[1fr_420px]`

#### 4.4.1 Left Column

**Problem Statement** — white card, `rounded-2xl border border-slate-200 p-5 shadow-sm`:
- Title: "Problem Statement" (`text-sm font-semibold text-slate-900`)
- Content: `text-sm leading-6 text-slate-600`
- Empty state: "Select a feature or create one to start the Research stage."

**Two sub-cards** in a `lg:grid-cols-2` grid:

1. **Specification Workspace** — Title, then artifact list:
   - Each artifact: `rounded-xl border border-slate-200 px-3 py-2` with path (`font-medium text-slate-900`), kind and stale indicator below
   - Empty: dashed border box "No spec artifacts yet."

2. **Architecture Decisions** — Same card style:
   - Lists only artifacts where `kind === "adr"`
   - Empty: "No ADRs linked yet."

**Three sub-cards** in a `lg:grid-cols-3` grid:

1. **Research** — lists research-stage artifacts. Empty: "No research artifacts."
2. **Build & Test** — lists build_test-stage artifacts. Empty: "No sandbox evidence yet."
3. **Release Prep** — lists release-stage artifacts. Empty: "No MR summary yet."

#### 4.4.2 Right Aside (420px)

##### Create Feature Form

White card, title "Create Feature":
- **Feature title** — text input
- **Short name** — text input, placeholder "short-name" (kebab-case)
- **Problem statement** — textarea, 4 rows
- Submit button: filled `bg-slate-900 text-white`

##### Sandbox Panel

White card with title "Sandbox Panel" and a status badge on the right.

**Metadata** (text-sm text-slate-600):
- Runtime: provider name (default "Docker")
- Branch: sandbox branch
- Resource usage: `{cpuPercent}% CPU · {memoryMb} MB RAM · {diskMb} MB disk` (or "n/a")
- Artifacts: count
- Jobs: count
- Evidence files: count

**Action buttons** (flex-wrap gap-2):
- "Create Sandbox" — filled, disabled when no feature or loading (`disabled:bg-slate-400 disabled:cursor-not-allowed`)
- "Start" — outlined, disabled when no sandbox or loading
- "Stop" — outlined, disabled when no sandbox or loading
- "Rebuild" — outlined, disabled when no sandbox or loading
- "Run Tests" — emerald-outlined, disabled when no sandbox or loading
- "Destroy" — rose-outlined, disabled when no sandbox or loading

**Command input** (inline form):
- Text input + "Run" button in a flex row
- Input: `min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm`
- Button: filled `bg-slate-900 text-white`, disabled when no sandbox or loading

**Preview URLs** section:
- Label: "PREVIEW URLS" in uppercase tracking
- Each URL is a clickable card with name (`font-medium text-slate-900`) and URL (`text-xs text-slate-500`)
- Empty: dashed box "No preview URLs yet."

**Logs** section:
- Label: "LOGS" in uppercase tracking
- Scrollable container: `max-h-40 overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700`
- Each log line: stream name (shrink-0) + message (flex-1)
- Empty: "No sandbox logs yet."

**Evidence** section:
- Label: "EVIDENCE" in uppercase tracking
- Each evidence file: card with path (`font-medium text-slate-900`) and content preview (`text-[11px] text-slate-500 whitespace-pre-wrap`)
- Empty: dashed box "No evidence files yet."

##### Feature List

White card, title "Feature List":
- Each feature is a button card identical in style to project cards
- Selected: `border-slate-900 bg-slate-900 text-white`
- Default: `border-slate-200 bg-white hover:border-slate-400`
- Content: title (`font-medium`) + branch name (`text-xs opacity-80`)
- Empty: dashed box "No features yet."

##### Repository Sync

White card, title "Repository Sync":
- Metadata: Status, Base branch, Changed files, Dirty reason (`text-sm text-slate-600`)
- Diff summary box: `rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700`
  - Title: "Diff summary" in `font-semibold text-slate-900`
  - Summary text
  - Stats line: "{added} added · {modified} modified · {deleted} deleted"
  - Empty: "Create a feature workspace to see branch changes."

---

## 5. States

### 5.1 Loading

- Projects list: shows `isLoadingProjects=true` — empty area renders without replacing content
- Workspace (project + features): `isLoadingWorkspace=true` — features area shows existing or empty
- Sandbox: `isLoadingSandbox=true` — all sandbox buttons become `disabled`, inputs are not blocked separately

There are no skeleton loaders or spinners. Content either renders or shows the last known state.

### 5.2 Empty

Every list section has a dedicated empty state:
- No projects → dashed border placeholder
- No features → dashed border placeholder
- No spec artifacts → dashed border placeholder
- No ADRs → dashed border placeholder
- No build/test artifacts → text placeholder
- No release artifacts → text placeholder
- No preview URLs → dashed border placeholder
- No logs → text placeholder
- No evidence → dashed border placeholder

### 5.3 Error

Single error banner at the top of the main content area. Shows the error message text returned from the API. Only one error at a time — new errors replace previous ones.

### 5.4 Notice/Success

Same position as error, different coloring (emerald). Shown after successful mutations (create project, create feature, create sandbox, run command, etc.). Auto-replaced by subsequent notices or errors.

### 5.5 Stale Artifact Indication

Artifacts with `stale: true` display a `stale: {reason}` label in smaller text below the artifact path. The stale state does not block the UI — artifacts remain visible and selectable, but the stale status is not hidden.

---

## 6. Responsive Behavior

- **Sidebar**: always visible at all screen sizes (no collapse/hamburger in current implementation)
- **Stage cards**: single column on small screens, 4 columns on `lg` and above
- **Content/aside layout**: single column below `xl`, side-by-side (`1fr 420px`) on `xl`
- **Sub-card grids**: 2-column for spec/ADR at `lg`, 3-column for stage artifacts at `lg`
- **Header actions**: wrap on small screens, inline row on `lg`
- **Project form inputs**: 2-column for branch/type at `sm?` — uses `grid-cols-2`
- All inputs use `w-full` for their container to fill available space

---

## 7. Interactive Behavior

### 7.1 Project Selection

Clicking a project button in the sidebar:
1. Sets `selectedProjectId`
2. Triggers `useEffect` that fetches project details and features
3. Clears sandbox state
4. Resets `selectedFeatureId` to the first available feature

### 7.2 Feature Selection

Clicking a feature in the Feature List card:
1. Sets `selectedFeatureId`
2. Triggers `useEffect` that fetches sandbox state, logs, presets, repository state, and diff summary in parallel

### 7.3 Create Project (form submit)

1. POST to `/api/v1/projects`
2. On success: sets notice, resets form, selects the new project
3. On failure: sets error

### 7.4 Create Feature (form submit)

1. POST to `/api/v1/projects/{projectId}/features`
2. Refetches project and features list
3. Selects the new feature
4. Clears sandbox state

### 7.5 Sandbox Lifecycle

- **Create**: POST to create → sets sandbox state
- **Start/Stop/Rebuild**: POST to each action → updates sandbox state
- **Destroy**: POST to destroy → clears sandbox state and logs
- **Run Command**: POST with command string → updates sandbox state
- **Run Tests**: POST with preset ID and command → updates sandbox state

After each mutation, `refreshSandbox()` is called to reload full sandbox state including logs, presets, repository state, and diff summary.

### 7.6 Disabled States

Buttons are disabled (with `disabled:cursor-not-allowed` and muted styling) when:
- No feature is selected (Create Sandbox)
- No sandbox exists (Start, Stop, Rebuild, Run Tests, Destroy, Run command)
- Any sandbox operation is in flight (`isLoadingSandbox`)

---

## 8. Data Flow Summary

- `GET /api/v1/projects` — loads project list on mount
- `GET /api/v1/projects/{id}` — loads single project on selection
- `GET /api/v1/projects/{id}/features` — loads features for selected project
- `GET /api/v1/projects/{id}/features/{fid}/sandbox` — loads sandbox state
- `GET .../sandbox/logs` — loads sandbox logs
- `GET .../sandbox/presets` — loads command presets
- `GET .../git-state` — loads repository state
- `GET .../git-state/diff-summary` — loads diff summary

All API calls go through `apiFetch` (throws on non-OK) or `apiFetchOptional` (returns `null` on 404/204). Both add `Content-Type: application/json` headers and parse JSON responses.
