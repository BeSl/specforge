"use client";

import { FormEvent, useEffect, useState } from "react";
import { ChatPanel, ChatMessage, ChatActions, ChatArtifact } from "../components/chat";
import { StagePipeline, StageTimeline, VizSwitcher, StageItem } from "../components/stage-viz";
import { getMockData, registerDemoModeCallback, triggerDemoMode } from "./mock-data";

type ApiList<T> = {
  [key: string]: T[];
};

type Project = {
  id: string;
  name: string;
  repositoryUrl: string;
  defaultBranch: string;
  projectType: string;
  featureCount: number;
  createdAt: string;
  updatedAt: string;
};

type Artifact = {
  id: string;
  path: string;
  kind: string;
  stage: string;
  stale: boolean;
  staleReason?: string;
  staleWaived: boolean;
  staleWaiverReason?: string;
  staleWaiverActor?: string;
  updatedAt: string;
};

type SandboxPreviewUrl = {
  name: string;
  url: string;
};

type SandboxResourceUsage = {
  cpuPercent: number;
  memoryMb: number;
  diskMb: number;
};

type SandboxLog = {
  timestamp: string;
  stream: string;
  message: string;
};

type SandboxEvidence = {
  path: string;
  content: string;
  createdAt: string;
};

type SandboxJob = {
  id: string;
  kind: string;
  status: string;
  projectId: string;
  featureId: string;
  environmentId: string;
  branch: string;
  command?: string;
  presetId?: string;
  message?: string;
  error?: string;
  evidence: SandboxEvidence[];
  createdAt: string;
  startedAt: string;
  finishedAt: string;
};

type CommandPreset = {
  id: string;
  name: string;
  command: string;
  platform: string;
  description: string;
};

type RepositoryState = {
  repoId: string;
  branch: string;
  baseBranch: string;
  status: string;
  isDirty: boolean;
  isConflicted: boolean;
  dirtyReason?: string;
  conflictReason?: string;
  changedFiles: number;
  addedFiles: number;
  modifiedFiles: number;
  deletedFiles: number;
  summary: string;
  checkedAt: string;
};

type DiffSummary = {
  repoId: string;
  baseBranch: string;
  compareBranch: string;
  addedFiles: number;
  modifiedFiles: number;
  deletedFiles: number;
  changes: { path: string; kind: string; bytes: number; preview?: string }[];
  summary: string;
  generatedAt: string;
};

type SandboxState = {
  id: string;
  projectId: string;
  featureId: string;
  branch: string;
  status: string;
  provider: string;
  previewUrls: SandboxPreviewUrl[];
  resourceUsage: SandboxResourceUsage;
  jobs: SandboxJob[];
  evidence: SandboxEvidence[];
  createdAt: string;
  updatedAt: string;
};

type StageState = {
  id: string;
  name: string;
  status: string;
  requiredArtifacts: string[];
  artifactCount: number;
  staleCount: number;
  staleReason?: string;
  blockingIssues: string[];
  lastUpdated: string;
};

type Feature = {
  id: string;
  projectId: string;
  title: string;
  shortName: string;
  branch: string;
  status: string;
  currentStage: string;
  problemStatement?: string;
  artifacts: Artifact[];
  stages: StageState[];
  createdAt: string;
  updatedAt: string;
};

type WorkspaceResponse = ApiList<Project> & {
  project?: Project;
  features?: Feature[];
};

type CreateProjectForm = {
  name: string;
  repositoryUrl: string;
  defaultBranch: string;
  projectType: string;
};

type CreateFeatureForm = {
  title: string;
  shortName: string;
  problemStatement: string;
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8080";

const initialProjectForm: CreateProjectForm = {
  name: "",
  repositoryUrl: "",
  defaultBranch: "main",
  projectType: "web",
};

const initialFeatureForm: CreateFeatureForm = {
  title: "",
  shortName: "",
  problemStatement: "",
};

const navItems = ["Overview", "Stages", "Specifications", "Tasks", "Sandbox", "Tests & Quality", "Repositories", "CI/CD", "Settings"];

function stageTone(status: string) {
  switch (status) {
    case "done":    return "tone-done";
    case "active":  return "tone-active";
    case "stale":   return "tone-stale";
    case "blocked": return "tone-blocked";
    default:        return "tone-default";
  }
}

function statusTone(status: string) {
  switch (status) {
    case "done":    return "tone-done";
    case "active":  return "tone-active";
    case "running": return "tone-done";
    case "starting":return "tone-stale";
    case "stopped": return "tone-default";
    case "stale":   return "tone-stale";
    case "blocked": return "tone-blocked";
    default:        return "tone-default";
  }
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    const mock = getMockData<T>(path, init);
    if (mock) {
      triggerDemoMode();
      if (mock.delay) await new Promise((r) => setTimeout(r, mock.delay));
      return mock.data;
    }
    throw new Error("API unreachable");
  }

  if (!response.ok) {
    let message = `${response.status} ${response.statusText}`;
    try {
      const body = (await response.json()) as { error?: { message?: string } };
      if (body?.error?.message) {
        message = body.error.message;
      }
    } catch {
      // Keep the generic message when the body is not JSON.
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
}

async function apiFetchOptional<T>(path: string, init?: RequestInit): Promise<T | null> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    const mock = getMockData<T>(path, init);
    if (mock) {
      triggerDemoMode();
      if (mock.delay) await new Promise((r) => setTimeout(r, mock.delay));
      return mock.data;
    }
    return null;
  }

  if (response.status === 404 || response.status === 204) {
    return null;
  }

  if (!response.ok) {
    let message = `${response.status} ${response.statusText}`;
    try {
      const body = (await response.json()) as { error?: { message?: string } };
      if (body?.error?.message) {
        message = body.error.message;
      }
    } catch {
      // Keep the generic message when the body is not JSON.
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
}

export default function Home() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [features, setFeatures] = useState<Feature[]>([]);
  const [selectedFeatureId, setSelectedFeatureId] = useState<string | null>(null);
  const [projectForm, setProjectForm] = useState<CreateProjectForm>(initialProjectForm);
  const [featureForm, setFeatureForm] = useState<CreateFeatureForm>(initialFeatureForm);
  const [sandbox, setSandbox] = useState<SandboxState | null>(null);
  const [sandboxLogs, setSandboxLogs] = useState<SandboxLog[]>([]);
  const [sandboxPresets, setSandboxPresets] = useState<CommandPreset[]>([]);
  const [repositoryState, setRepositoryState] = useState<RepositoryState | null>(null);
  const [diffSummary, setDiffSummary] = useState<DiffSummary | null>(null);
  const [sandboxCommand, setSandboxCommand] = useState("npm test");
  const [isLoadingProjects, setIsLoadingProjects] = useState(true);
  const [isLoadingWorkspace, setIsLoadingWorkspace] = useState(false);
  const [isLoadingSandbox, setIsLoadingSandbox] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showChat, setShowChat] = useState(false);
  const [stageViz, setStageViz] = useState<"grid" | "pipeline" | "timeline">("grid");
  const [activeNav, setActiveNav] = useState("Stages");
  const [isDemoMode, setIsDemoMode] = useState(false);

  const selectedFeature = features.find((feature) => feature.id === selectedFeatureId) ?? features[0] ?? null;

  useEffect(() => {
    registerDemoModeCallback(() => setIsDemoMode(true));
    return () => registerDemoModeCallback(null);
  }, []);

  useEffect(() => {
    let ignore = false;

    async function loadProjects() {
      setIsLoadingProjects(true);
      setError(null);
      try {
        const result = await apiFetch<ApiList<Project>>("/api/v1/projects");
        if (ignore) {
          return;
        }
        setProjects(result.projects ?? []);
        if (!selectedProjectId && result.projects && result.projects.length > 0) {
          setSelectedProjectId(result.projects[0].id);
        }
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : "Failed to load projects");
        }
      } finally {
        if (!ignore) {
          setIsLoadingProjects(false);
        }
      }
    }

    void loadProjects();
    return () => {
      ignore = true;
    };
  }, [selectedProjectId]);

  useEffect(() => {
    if (!selectedProjectId) {
      setSelectedProject(null);
      setFeatures([]);
      setSelectedFeatureId(null);
      return;
    }

    let ignore = false;
    async function loadWorkspace() {
      setIsLoadingWorkspace(true);
      setError(null);
      try {
        const [project, featuresResult] = await Promise.all([
          apiFetch<Project>(`/api/v1/projects/${selectedProjectId}`),
          apiFetch<ApiList<Feature>>(`/api/v1/projects/${selectedProjectId}/features`),
        ]);
        if (ignore) {
          return;
        }
        setSelectedProject(project);
        const nextFeatures = featuresResult.features ?? [];
        setFeatures(nextFeatures);
        setSelectedFeatureId((current) => {
          if (current && nextFeatures.some((feature) => feature.id === current)) {
            return current;
          }
          return nextFeatures[0]?.id ?? null;
        });
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : "Failed to load project workspace");
        }
      } finally {
        if (!ignore) {
          setIsLoadingWorkspace(false);
        }
      }
    }

    void loadWorkspace();
    return () => {
      ignore = true;
    };
  }, [selectedProjectId]);

  async function refreshSandbox(projectId: string, featureId: string) {
    const [currentSandbox, logsResult, presetsResult] = await Promise.all([
      apiFetchOptional<SandboxState>(`/api/v1/projects/${projectId}/features/${featureId}/sandbox`),
      apiFetchOptional<{ logs: SandboxLog[] }>(`/api/v1/projects/${projectId}/features/${featureId}/sandbox/logs`),
      apiFetchOptional<{ presets: CommandPreset[] }>(`/api/v1/projects/${projectId}/features/${featureId}/sandbox/presets`),
    ]);
    setSandbox(currentSandbox);
    setSandboxLogs(logsResult?.logs ?? []);
    setSandboxPresets(presetsResult?.presets ?? []);
  }

  useEffect(() => {
    if (!selectedProjectId || !selectedFeature?.id) {
      setSandbox(null);
      setSandboxLogs([]);
      setSandboxPresets([]);
      setRepositoryState(null);
      setDiffSummary(null);
      return;
    }

    let ignore = false;
    async function loadSandbox() {
      setIsLoadingSandbox(true);
      setError(null);
      try {
        const [currentSandbox, logsResult, presetsResult, stateResult, diffResult] = await Promise.all([
          apiFetchOptional<SandboxState>(`/api/v1/projects/${selectedProjectId}/features/${selectedFeature.id}/sandbox`),
          apiFetchOptional<{ logs: SandboxLog[] }>(`/api/v1/projects/${selectedProjectId}/features/${selectedFeature.id}/sandbox/logs`),
          apiFetchOptional<{ presets: CommandPreset[] }>(`/api/v1/projects/${selectedProjectId}/features/${selectedFeature.id}/sandbox/presets`),
          apiFetchOptional<{ state: RepositoryState }>(`/api/v1/projects/${selectedProjectId}/features/${selectedFeature.id}/git-state`),
          apiFetchOptional<{ diffSummary: DiffSummary }>(`/api/v1/projects/${selectedProjectId}/features/${selectedFeature.id}/git-state/diff-summary`),
        ]);
        if (ignore) {
          return;
        }
        setSandbox(currentSandbox);
        setSandboxLogs(logsResult?.logs ?? []);
        setSandboxPresets(presetsResult?.presets ?? []);
        setRepositoryState(stateResult?.state ?? null);
        setDiffSummary(diffResult?.diffSummary ?? null);
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : "Failed to load sandbox state");
        }
      } finally {
        if (!ignore) {
          setIsLoadingSandbox(false);
        }
      }
    }

    void loadSandbox();
    return () => {
      ignore = true;
    };
  }, [selectedProjectId, selectedFeature?.id]);

  async function handleCreateProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    try {
      const project = await apiFetch<Project>("/api/v1/projects", {
        method: "POST",
        body: JSON.stringify(projectForm),
      });
      setNotice(`Created project ${project.name}`);
      setProjectForm(initialProjectForm);
      setProjects((current) => [project, ...current.filter((item) => item.id !== project.id)]);
      setSelectedProjectId(project.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create project");
    }
  }

  async function handleCreateFeature(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedProjectId) {
      setError("Select a project before creating a feature");
      return;
    }
    setError(null);
    setNotice(null);
    try {
      const createdFeature = await apiFetch<Feature>(`/api/v1/projects/${selectedProjectId}/features`, {
        method: "POST",
        body: JSON.stringify(featureForm),
      });
      const [project, refreshed] = await Promise.all([
        apiFetch<Project>(`/api/v1/projects/${selectedProjectId}`),
        apiFetch<ApiList<Feature>>(`/api/v1/projects/${selectedProjectId}/features`),
      ]);
      setNotice(`Created feature ${createdFeature.title}`);
      setFeatureForm(initialFeatureForm);
      setSelectedProject(project);
      setFeatures(refreshed.features ?? []);
      setSelectedFeatureId(createdFeature.id);
      setSandbox(null);
      setSandboxLogs([]);
      setSandboxPresets([]);
      setRepositoryState(null);
      setDiffSummary(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create feature");
    }
  }

  async function handleCreateSandbox() {
    if (!selectedProjectId || !selectedFeature?.id) {
      setError("Select a feature before creating a sandbox");
      return;
    }
    setError(null);
    setNotice(null);
    setIsLoadingSandbox(true);
    try {
      const created = await apiFetch<SandboxState>(
        `/api/v1/projects/${selectedProjectId}/features/${selectedFeature.id}/sandbox`,
        {
          method: "POST",
          body: JSON.stringify({ branch: selectedFeature.branch }),
        }
      );
      setSandbox(created);
      setNotice(`Created sandbox ${created.id}`);
      await refreshSandbox(selectedProjectId, selectedFeature.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create sandbox");
    } finally {
      setIsLoadingSandbox(false);
    }
  }

  async function handleSandboxAction(path: "start" | "stop" | "rebuild") {
    if (!selectedProjectId || !selectedFeature?.id) {
      setError("Select a feature before managing the sandbox");
      return;
    }
    setError(null);
    setNotice(null);
    setIsLoadingSandbox(true);
    try {
      const nextState = await apiFetch<SandboxState>(
        `/api/v1/projects/${selectedProjectId}/features/${selectedFeature.id}/sandbox/${path}`,
        {
          method: "POST",
        }
      );
      setSandbox(nextState);
      setNotice(
        path === "start" ? "Sandbox started" : path === "stop" ? "Sandbox stopped" : "Sandbox rebuilt"
      );
      await refreshSandbox(selectedProjectId, selectedFeature.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to ${path} sandbox`);
    } finally {
      setIsLoadingSandbox(false);
    }
  }

  async function handleDestroySandbox() {
    if (!selectedProjectId || !selectedFeature?.id) {
      setError("Select a feature before managing the sandbox");
      return;
    }
    setError(null);
    setNotice(null);
    setIsLoadingSandbox(true);
    try {
      await apiFetchOptional<null>(`/api/v1/projects/${selectedProjectId}/features/${selectedFeature.id}/sandbox/destroy`, {
        method: "POST",
      });
      setSandbox(null);
      setSandboxLogs([]);
      setNotice("Sandbox destroyed");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to destroy sandbox");
    } finally {
      setIsLoadingSandbox(false);
    }
  }

  async function handleRunCommand(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedProjectId || !selectedFeature?.id) {
      setError("Select a feature before running a sandbox command");
      return;
    }
    setError(null);
    setNotice(null);
    setIsLoadingSandbox(true);
    try {
      const nextState = await apiFetch<SandboxState>(
        `/api/v1/projects/${selectedProjectId}/features/${selectedFeature.id}/sandbox/run-command`,
        {
          method: "POST",
          body: JSON.stringify({ command: sandboxCommand }),
        }
      );
      setSandbox(nextState);
      setNotice(`Ran command: ${sandboxCommand}`);
      await refreshSandbox(selectedProjectId, selectedFeature.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to run sandbox command");
    } finally {
      setIsLoadingSandbox(false);
    }
  }

  async function handleRunTest() {
    if (!selectedProjectId || !selectedFeature?.id) {
      setError("Select a feature before running tests");
      return;
    }
    const preset = sandboxPresets.find((item) => item.platform === "web" && item.id.includes("test")) ?? sandboxPresets.find((item) => item.id.includes("test"));
    setError(null);
    setNotice(null);
    setIsLoadingSandbox(true);
    try {
      const nextState = await apiFetch<SandboxState>(
        `/api/v1/projects/${selectedProjectId}/features/${selectedFeature.id}/sandbox/test`,
        {
          method: "POST",
          body: JSON.stringify({
            presetId: preset?.id ?? "",
            command: preset?.command ?? "npm test",
          }),
        }
      );
      setSandbox(nextState);
      setNotice(`Ran tests with ${preset?.name ?? "default preset"}`);
      await refreshSandbox(selectedProjectId, selectedFeature.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to run tests");
    } finally {
      setIsLoadingSandbox(false);
    }
  }

  function handlePlaceholderAction(action: string) {
    setError(null);
    if (!selectedProjectId) {
      setError("Select a project first");
      return;
    }
    if (!selectedFeature) {
      setError("Create or select a feature to use this action");
      return;
    }
    setNotice(`${action} — API endpoint not connected in this preview`);
  }

  const currentProjectName = selectedProject?.name ?? "No project selected";
  const currentBranch = selectedFeature?.branch ?? selectedProject?.defaultBranch ?? "main";
  const currentStatus = selectedFeature?.status ?? "not started";
  const stageCards = selectedFeature?.stages ?? [];
  const specArtifacts = (selectedFeature?.artifacts ?? []).filter((artifact) => artifact.stage === "specification");
  const buildArtifacts = (selectedFeature?.artifacts ?? []).filter((artifact) => artifact.stage === "build_test");
  const releaseArtifacts = (selectedFeature?.artifacts ?? []).filter((artifact) => artifact.stage === "release_prep");
  const researchArtifacts = (selectedFeature?.artifacts ?? []).filter((artifact) => artifact.stage === "research");

  return (
    <main className="wf-layout" style={{ minHeight: '100vh' }}>
      {/* ── Sidebar ─────────────────────────────────────────────── */}
      <aside className="wf-sidebar">
        <div>
          <div style={{ fontSize: 26, fontWeight: 600, letterSpacing: '-0.022em' }}>SpecForge</div>
          <div className="muted" style={{ fontSize: 12, marginTop: 2, display: 'flex', alignItems: 'center', gap: 6 }}>
            AI-first SDD control plane
            {isDemoMode ? <span style={{ fontSize: 9, background: 'var(--paper-2)', padding: '1px 5px', borderRadius: 4, color: 'var(--ink-4)' }}>Demo</span> : null}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {navItems.map((item) => (
            <button
              key={item}
              type="button"
              className={item === activeNav ? "nav-item active" : "nav-item"}
              onClick={() => { setActiveNav(item); if (item !== "Stages") setNotice(`${item} — section coming soon`); }}
            >
              {item}
            </button>
          ))}
        </div>

        <div>
          <div className="label-tiny" style={{ marginBottom: 8 }}>Projects</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {projects.map((project) => (
              <button
                key={project.id}
                type="button"
                onClick={() => setSelectedProjectId(project.id)}
                className="card"
                style={{
                  width: '100%',
                  textAlign: 'left',
                  cursor: 'pointer',
                  border: 'none',
                  padding: '8px 10px',
                  background: selectedProjectId === project.id ? 'var(--ink)' : 'var(--surface)',
                  color: selectedProjectId === project.id ? 'var(--paper)' : 'var(--ink)',
                  borderRadius: 8,
                  fontFamily: 'inherit',
                  fontSize: 13,
                }}
              >
                <div style={{ fontWeight: 700 }}>{project.name}</div>
                <div style={{ fontSize: 11, opacity: 0.75, marginTop: 1 }}>
                  {project.defaultBranch} · {project.featureCount} feature{project.featureCount === 1 ? "" : "s"}
                </div>
              </button>
            ))}
            {projects.length === 0 && !isLoadingProjects ? (
              <div className="card dashed" style={{ padding: '10px', fontSize: 12, textAlign: 'center' }}>
                <span className="muted">No projects yet.</span>
              </div>
            ) : null}
          </div>
        </div>

        <form onSubmit={handleCreateProject} style={{ display: selectedProjectId ? 'flex' : 'none', flexDirection: 'column', gap: 6 }}>
          <div className="label-tiny">Create Project</div>
          <input
            value={projectForm.name}
            onChange={(event) => setProjectForm((current) => ({ ...current, name: event.target.value }))}
            placeholder="Project name"
            className="sk-input"
            style={{ width: '100%' }}
          />
          <input
            value={projectForm.repositoryUrl}
            onChange={(event) => setProjectForm((current) => ({ ...current, repositoryUrl: event.target.value }))}
            placeholder="Repository URL"
            className="sk-input"
            style={{ width: '100%' }}
          />
          <div style={{ display: 'flex', gap: 6 }}>
            <input
              value={projectForm.defaultBranch}
              onChange={(event) => setProjectForm((current) => ({ ...current, defaultBranch: event.target.value }))}
              placeholder="main"
              className="sk-input"
              style={{ flex: 1, width: 'auto' }}
            />
            <input
              value={projectForm.projectType}
              onChange={(event) => setProjectForm((current) => ({ ...current, projectType: event.target.value }))}
              placeholder="web"
              className="sk-input"
              style={{ flex: 1, width: 'auto' }}
            />
          </div>
          <button type="submit" className="sk-btn solid" style={{ justifyContent: 'center', width: '100%' }}
            disabled={!projectForm.name.trim() || isLoadingProjects}>
            Create Project
          </button>
        </form>
      </aside>

      {/* ── Main Content ────────────────────────────────────────── */}
      <section className="wf-main" style={{ overflow: 'auto' }}>
        {!selectedProjectId ? (
          /* ── Empty state: no project selected ── */
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            minHeight: 'calc(100vh - 80px)', gap: 18, textAlign: 'center',
          }}>
            <div>
              <div style={{ fontSize: 48, fontWeight: 700, letterSpacing: '-0.03em', color: 'var(--ink-3)' }}>
                SpecForge
              </div>
              <div className="h-lg muted" style={{ maxWidth: 460, marginTop: 8 }}>
                Initialize a project workspace
              </div>
            </div>
            <form className="card" onSubmit={handleCreateProject} style={{ width: 'min(520px, 100%)', display: 'flex', flexDirection: 'column', gap: 12, textAlign: 'left' }}>
              <div>
                <div className="label-tiny">Project Settings</div>
                <div style={{ fontSize: 12, color: 'var(--ink-3)', marginTop: 4 }}>
                  Configure the repository and runtime target before preparing the container.
                </div>
              </div>
              <input
                value={projectForm.name}
                onChange={(event) => setProjectForm((current) => ({ ...current, name: event.target.value }))}
                placeholder="Project name"
                className="sk-input"
                style={{ width: '100%' }}
              />
              <input
                value={projectForm.repositoryUrl}
                onChange={(event) => setProjectForm((current) => ({ ...current, repositoryUrl: event.target.value }))}
                placeholder="Repository URL"
                className="sk-input"
                style={{ width: '100%' }}
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <input
                  value={projectForm.defaultBranch}
                  onChange={(event) => setProjectForm((current) => ({ ...current, defaultBranch: event.target.value }))}
                  placeholder="main"
                  className="sk-input"
                  style={{ width: '100%' }}
                />
                <input
                  value={projectForm.projectType}
                  onChange={(event) => setProjectForm((current) => ({ ...current, projectType: event.target.value }))}
                  placeholder="web"
                  className="sk-input"
                  style={{ width: '100%' }}
                />
              </div>
              <button type="submit" className="sk-btn solid" style={{ justifyContent: 'center', width: '100%' }}
                disabled={!projectForm.name.trim() || isLoadingProjects}>
                Initialize Project
              </button>
            </form>
          </div>
        ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

          {/* Header */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <div className="label-tiny">Current Workspace</div>
                <div className="h-md" style={{ marginTop: 4 }}>{currentProjectName}</div>
                <div className="muted" style={{ fontSize: 12 }}>
                  branch: {currentBranch} · project type: {selectedProject?.projectType ?? "n/a"}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                <button className="sk-btn solid" type="button" onClick={() => handlePlaceholderAction("Run Sandbox")}>Run Sandbox</button>
                <button className="sk-btn" type="button" onClick={() => handlePlaceholderAction("Open Preview")}>Open Preview</button>
                <button className="sk-btn" type="button" onClick={() => handlePlaceholderAction("Create MR")}>Create MR</button>
                <button
                  className={`sk-btn ${showChat ? 'accent' : ''}`}
                  type="button"
                  onClick={() => setShowChat((c) => !c)}
                  style={showChat ? { color: '#fff' } : {}}
                >
                  {showChat ? "Assistant" : "Chat"}
                </button>
              </div>
            </div>
            <div className="row" style={{ gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
              <span className={`sk-pill ${statusTone(currentStatus)}`} style={{ borderColor: 'currentColor' }}>{currentStatus}</span>
              <span className="sk-pill">stage · {selectedFeature?.currentStage ?? "research"}</span>
              <span className="sk-pill">{selectedFeature?.artifacts.length ?? 0} artifacts</span>
            </div>
          </div>

          {/* Banners (error XOR notice) */}
          {error ? <div className="card tone-blocked" style={{ padding: '8px 14px', fontSize: 13, display: 'flex', gap: 8, alignItems: 'center' }}>
            <span style={{ flex: 1 }}>{error}</span>
            <button type="button" onClick={() => setError(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', fontSize: 16, lineHeight: 1, padding: 0, fontFamily: 'inherit' }}>×</button>
          </div> :
           notice ? <div className="card tone-done" style={{ padding: '8px 14px', fontSize: 13, display: 'flex', gap: 8, alignItems: 'center' }}>
            <span style={{ flex: 1 }}>{notice}</span>
            <button type="button" onClick={() => setNotice(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, lineHeight: 1, padding: 0, fontFamily: 'inherit', color: 'inherit' }}>×</button>
          </div> : null}

          {/* Stage Cards */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div className="h-sm" style={{ fontSize: 14 }}>Stages</div>
            <VizSwitcher value={stageViz} onChange={(v) => setStageViz(v as "grid" | "pipeline" | "timeline")} />
          </div>
          {(() => {
            const displayedStages: StageItem[] = stageCards.length > 0
              ? stageCards
              : ["research", "specification", "build_test", "release_prep"].map((id, i) => ({
                  id, name: id, status: "not started",
                  requiredArtifacts: [], artifactCount: 0, staleCount: 0,
                  blockingIssues: [], lastUpdated: "",
                }));
            if (stageViz === "pipeline") return <StagePipeline stages={displayedStages} />;
            if (stageViz === "timeline") return <StageTimeline stages={displayedStages} />;
            return (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
                {displayedStages.map((stage, i) => (
                  <div key={stage.id} className={`card ${stageTone(stage.status)}`} style={{ padding: 12 }}>
                    <div className="row between" style={{ marginBottom: 8 }}>
                      <div className="row" style={{ gap: 6 }}>
                        <span className="stage-num" style={{ width: 22, height: 22, fontSize: 13 }}>{i + 1}</span>
                        <span className="h-sm" style={{ fontSize: 14 }}>{stage.name}</span>
                      </div>
                      <span className="sk-pill" style={{ fontSize: 10, padding: '0 8px', borderColor: 'currentColor', color: 'inherit', background: 'transparent' }}>
                        {stage.status}
                      </span>
                    </div>
                    <div style={{ fontSize: 12, opacity: 0.9 }}>
                      {stage.artifactCount} artifact{stage.artifactCount === 1 ? "" : "s"}
                    </div>
                    <div style={{ fontSize: 11, opacity: 0.7, marginTop: 2 }}>
                      stale: {stage.staleCount}
                      {stage.staleReason ? ` · ${stage.staleReason}` : ""}
                    </div>
                    <div style={{ marginTop: 8, fontSize: 11, opacity: 0.8 }}>
                      {stage.requiredArtifacts.map((artifact) => (
                        <div key={artifact}>{artifact}</div>
                      ))}
                      {stage.blockingIssues.map((issue) => (
                        <div key={issue}>{issue}</div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}

          {/* Two-Column Layout / Chat Mode */}
          {showChat ? (
            <div style={{ display: 'flex', gap: 14, minHeight: 0 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {/* Problem Statement */}
                  <div className="card">
                    <div className="h-sm">Problem Statement</div>
                    <p style={{ fontSize: 12, color: 'var(--ink-2)', marginTop: 6, lineHeight: 1.5 }}>
                      {selectedFeature?.problemStatement || "Select a feature or create one to start the Research stage."}
                    </p>
                  </div>

                  {/* Spec + ADRs */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div className="card">
                      <div className="h-sm">Specification Workspace</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}>
                        {specArtifacts.length > 0 ? (
                          specArtifacts.map((artifact) => (
                            <div key={artifact.id} className="card" style={{ padding: '8px 12px', borderWidth: 1.5, borderColor: 'var(--ink-3)' }}>
                              <div style={{ fontSize: 12, fontWeight: 700 }}>{artifact.path}</div>
                              <div style={{ fontSize: 11 }} className="muted">
                                {artifact.kind}
                                {artifact.stale ? ` · stale: ${artifact.staleReason ?? "yes"}` : ""}
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="card dashed" style={{ padding: 10, fontSize: 12, textAlign: 'center', minHeight: 40, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <span className="muted">No spec artifacts yet.</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="card">
                      <div className="h-sm">Architecture Decisions</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}>
                        {selectedFeature?.artifacts.some((artifact) => artifact.kind === "adr") ? (
                          selectedFeature.artifacts
                            .filter((artifact) => artifact.kind === "adr")
                            .map((artifact) => (
                              <div key={artifact.id} className="card" style={{ padding: '8px 12px', borderWidth: 1.5, borderColor: 'var(--ink-3)' }}>
                                <div style={{ fontSize: 12, fontWeight: 700 }}>{artifact.path}</div>
                              </div>
                            ))
                        ) : (
                          <div className="card dashed" style={{ padding: 10, fontSize: 12, textAlign: 'center', minHeight: 40, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <span className="muted">No ADRs linked yet.</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Research / Build / Release */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                    <div className="card">
                      <div className="h-sm">Research</div>
                      <div style={{ marginTop: 6, fontSize: 12, color: 'var(--ink-2)' }}>
                        {researchArtifacts.length > 0 ? (
                          researchArtifacts.map((artifact) => (
                            <div key={artifact.id} style={{ padding: '4px 0' }}>{artifact.path}</div>
                          ))
                        ) : (
                          <div className="muted">No research artifacts.</div>
                        )}
                      </div>
                    </div>
                    <div className="card">
                      <div className="h-sm">Build &amp; Test</div>
                      <div style={{ marginTop: 6, fontSize: 12, color: 'var(--ink-2)' }}>
                        {buildArtifacts.length > 0 ? (
                          buildArtifacts.map((artifact) => (
                            <div key={artifact.id} style={{ padding: '4px 0' }}>{artifact.path}</div>
                          ))
                        ) : (
                          <div className="muted">No sandbox evidence yet.</div>
                        )}
                      </div>
                    </div>
                    <div className="card">
                      <div className="h-sm">Release Prep</div>
                      <div style={{ marginTop: 6, fontSize: 12, color: 'var(--ink-2)' }}>
                        {releaseArtifacts.length > 0 ? (
                          releaseArtifacts.map((artifact) => (
                            <div key={artifact.id} style={{ padding: '4px 0' }}>{artifact.path}</div>
                          ))
                        ) : (
                          <div className="muted">No MR summary yet.</div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div style={{ width: 380, flexShrink: 0, display: 'flex', flexDirection: 'column' }}>
                <ChatPanel title="Assistant" subtitle="scoped to build_test stage" status="active"
                  contextChips={[
                    { label: "orbital-billing" },
                    { label: "pricing-feature", tone: "var(--done)" },
                  ]}>
                  <ChatMessage role="assistant" name="SpecForge" time="just now">
                    I've reviewed the spec. The pricing schema looks clean. Ready to proceed with build.
                    <ChatActions items={[
                      { label: "Generate code", primary: true },
                      { label: "Review spec" },
                      { label: "Suggest tests", ghost: true },
                    ]} />
                  </ChatMessage>
                  <ChatMessage role="user" name="You" time="2m ago">
                    Can you check the pricing spec for edge cases?
                  </ChatMessage>
                  <ChatMessage role="assistant" name="SpecForge" time="3m ago">
                    Here's the current spec draft:
                    <ChatArtifact path="spec/pricing.md" kind="spec" lines={[
                      "## Pricing Tiers",
                      { type: "add", text: "+ Free: $0/month" },
                      { type: "add", text: "+ Pro: $29/month" },
                      { type: "rem", text: "- Enterprise: contact sales" },
                    ]} />
                    <ChatActions items={[
                      { label: "Approve", primary: true },
                      { label: "Request changes" },
                    ]} />
                  </ChatMessage>
                </ChatPanel>
              </div>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 14 }}>
              {/* Left Column */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {/* Problem Statement */}
                <div className="card">
                  <div className="h-sm">Problem Statement</div>
                  <p style={{ fontSize: 12, color: 'var(--ink-2)', marginTop: 6, lineHeight: 1.5 }}>
                    {selectedFeature?.problemStatement || "Select a feature or create one to start the Research stage."}
                  </p>
                </div>

                {/* Spec + ADRs */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div className="card">
                    <div className="h-sm">Specification Workspace</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}>
                      {specArtifacts.length > 0 ? (
                        specArtifacts.map((artifact) => (
                          <div key={artifact.id} className="card" style={{ padding: '8px 12px', borderWidth: 1.5, borderColor: 'var(--ink-3)' }}>
                            <div style={{ fontSize: 12, fontWeight: 700 }}>{artifact.path}</div>
                            <div style={{ fontSize: 11 }} className="muted">
                              {artifact.kind}
                              {artifact.stale ? ` · stale: ${artifact.staleReason ?? "yes"}` : ""}
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="card dashed" style={{ padding: 10, fontSize: 12, textAlign: 'center', minHeight: 40, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <span className="muted">No spec artifacts yet.</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="card">
                    <div className="h-sm">Architecture Decisions</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}>
                      {selectedFeature?.artifacts.some((artifact) => artifact.kind === "adr") ? (
                        selectedFeature.artifacts
                          .filter((artifact) => artifact.kind === "adr")
                          .map((artifact) => (
                            <div key={artifact.id} className="card" style={{ padding: '8px 12px', borderWidth: 1.5, borderColor: 'var(--ink-3)' }}>
                              <div style={{ fontSize: 12, fontWeight: 700 }}>{artifact.path}</div>
                            </div>
                          ))
                      ) : (
                        <div className="card dashed" style={{ padding: 10, fontSize: 12, textAlign: 'center', minHeight: 40, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <span className="muted">No ADRs linked yet.</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Research / Build / Release */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                  <div className="card">
                    <div className="h-sm">Research</div>
                    <div style={{ marginTop: 6, fontSize: 12, color: 'var(--ink-2)' }}>
                      {researchArtifacts.length > 0 ? (
                        researchArtifacts.map((artifact) => (
                          <div key={artifact.id} style={{ padding: '4px 0' }}>{artifact.path}</div>
                        ))
                      ) : (
                        <div className="muted">No research artifacts.</div>
                      )}
                    </div>
                  </div>
                  <div className="card">
                    <div className="h-sm">Build &amp; Test</div>
                    <div style={{ marginTop: 6, fontSize: 12, color: 'var(--ink-2)' }}>
                      {buildArtifacts.length > 0 ? (
                        buildArtifacts.map((artifact) => (
                          <div key={artifact.id} style={{ padding: '4px 0' }}>{artifact.path}</div>
                        ))
                      ) : (
                        <div className="muted">No sandbox evidence yet.</div>
                      )}
                    </div>
                  </div>
                  <div className="card">
                    <div className="h-sm">Release Prep</div>
                    <div style={{ marginTop: 6, fontSize: 12, color: 'var(--ink-2)' }}>
                      {releaseArtifacts.length > 0 ? (
                        releaseArtifacts.map((artifact) => (
                          <div key={artifact.id} style={{ padding: '4px 0' }}>{artifact.path}</div>
                        ))
                      ) : (
                        <div className="muted">No MR summary yet.</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Aside */}
              <aside style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {/* Create Feature */}
                <form className="card" onSubmit={handleCreateFeature}
                  style={selectedProjectId && !features.length ? { borderColor: 'var(--accent)', boxShadow: '0 0 0 2px var(--accent-soft)' } : {}}>
                  <div className="h-sm" style={selectedProjectId && !features.length ? { color: 'var(--accent)' } : {}}>Create Feature</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}>
                    <input
                      value={featureForm.title}
                      onChange={(event) => setFeatureForm((current) => ({ ...current, title: event.target.value }))}
                      placeholder="Feature title"
                      className="sk-input"
                      style={{ width: '100%' }}
                    />
                    <input
                      value={featureForm.shortName}
                      onChange={(event) => setFeatureForm((current) => ({ ...current, shortName: event.target.value }))}
                      placeholder="short-name"
                      className="sk-input"
                      style={{ width: '100%' }}
                    />
                    <textarea
                      value={featureForm.problemStatement}
                      onChange={(event) => setFeatureForm((current) => ({ ...current, problemStatement: event.target.value }))}
                      placeholder="Problem statement"
                      rows={4}
                      className="sk-input sk-textarea"
                      style={{ width: '100%', resize: 'vertical' }}
                    />
                    <button type="submit" className={`sk-btn ${(selectedProjectId && !features.length) ? 'accent' : 'solid'}`}
                      style={{ justifyContent: 'center', width: '100%' }}
                      disabled={!featureForm.title.trim() || isLoadingWorkspace}>
                      Create Feature
                    </button>
                  </div>
                </form>

                {/* Sandbox Panel */}
                <div className="card"
                  style={sandbox ? { borderWidth: 2, borderColor: 'var(--accent)' } : {}}>
                  <div className="row between">
                    <div className="h-sm">Sandbox</div>
                    <span className={`sk-pill ${statusTone(sandbox?.status ?? "not started")}`}
                      style={{ borderColor: 'currentColor' }}>
                      {sandbox?.status ?? "not created"}
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--ink-2)', marginTop: 6, lineHeight: 1.6 }}>
                    Runtime: {sandbox?.provider ?? "Docker"}<br />
                    Branch: {sandbox?.branch ?? currentBranch}<br />
                    <span className="hl">
                      {sandbox
                        ? `${sandbox.resourceUsage.cpuPercent}% CPU · ${sandbox.resourceUsage.memoryMb} MB RAM · ${sandbox.resourceUsage.diskMb} MB disk`
                        : "Resource usage: n/a"}
                    </span>
                  </div>
                  <div className="row wrap" style={{ gap: 4, marginTop: 8 }}>
                    <button
                      type="button"
                      onClick={handleCreateSandbox}
                      disabled={!selectedFeature || isLoadingSandbox}
                      className="sk-btn solid"
                      style={{ fontSize: 11, padding: '3px 8px' }}
                    >
                      Create
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSandboxAction("start")}
                      disabled={!sandbox || isLoadingSandbox}
                      className="sk-btn"
                      style={{ fontSize: 11, padding: '3px 8px' }}
                    >
                      Start
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSandboxAction("stop")}
                      disabled={!sandbox || isLoadingSandbox}
                      className="sk-btn"
                      style={{ fontSize: 11, padding: '3px 8px' }}
                    >
                      Stop
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSandboxAction("rebuild")}
                      disabled={!sandbox || isLoadingSandbox}
                      className="sk-btn"
                      style={{ fontSize: 11, padding: '3px 8px' }}
                    >
                      Rebuild
                    </button>
                    <button
                      type="button"
                      onClick={handleRunTest}
                      disabled={!sandbox || isLoadingSandbox}
                      className="sk-btn"
                      style={{ fontSize: 11, padding: '3px 8px', borderColor: 'var(--done)', color: 'var(--done)' }}
                    >
                      Run Tests
                    </button>
                    <button
                      type="button"
                      onClick={handleDestroySandbox}
                      disabled={!sandbox || isLoadingSandbox}
                      className="sk-btn"
                      style={{ fontSize: 11, padding: '3px 8px', borderColor: 'var(--blocked)', color: 'var(--blocked)' }}
                    >
                      Destroy
                    </button>
                  </div>
                  <form className="row" style={{ gap: 6, marginTop: 8 }} onSubmit={handleRunCommand}>
                    <input
                      value={sandboxCommand}
                      onChange={(event) => setSandboxCommand(event.target.value)}
                      placeholder="Run command"
                      className="sk-input"
                      style={{ flex: 1, fontSize: 11, padding: '4px 8px' }}
                    />
                    <button
                      type="submit"
                      disabled={!sandbox || isLoadingSandbox}
                      className="sk-btn solid"
                      style={{ fontSize: 11, padding: '3px 10px' }}
                    >
                      Run
                    </button>
                  </form>

                  <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {/* Preview URLs */}
                    <div>
                      <div className="label-tiny">Preview URLs</div>
                      <div style={{ marginTop: 4, display: 'flex', flexDirection: 'column', gap: 4 }}>
                        {sandbox?.previewUrls.length ? (
                          sandbox.previewUrls.map((preview) => (
                            <a key={preview.url} href={preview.url} target="_blank" rel="noreferrer"
                              className="card" style={{ padding: '6px 10px', display: 'block', textDecoration: 'none', fontSize: 12 }}>
                              <div style={{ fontWeight: 600, color: 'var(--ink)' }}>{preview.name}</div>
                              <div style={{ fontSize: 10, color: 'var(--ink-4)' }}>{preview.url}</div>
                            </a>
                          ))
                        ) : (
                          <div className="card dashed" style={{ padding: 8, fontSize: 11, textAlign: 'center' }}>
                            <span className="muted">No preview URLs yet.</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Logs */}
                    <div>
                      <div className="label-tiny">Logs</div>
                      <div className="card paper" style={{ padding: 6, fontSize: 10, fontFamily: 'var(--mono)', color: 'var(--ink-2)', marginTop: 4, maxHeight: 120, overflow: 'auto' }}>
                        {sandboxLogs.length > 0 ? (
                          sandboxLogs.map((log, index) => (
                            <div key={`${log.timestamp}-${index}`} style={{ display: 'flex', gap: 6 }}>
                              <span style={{ fontWeight: 500, color: 'var(--ink-3)', flexShrink: 0 }}>{log.stream}</span>
                              <span>{log.message}</span>
                            </div>
                          ))
                        ) : (
                          <div className="muted">No sandbox logs yet.</div>
                        )}
                      </div>
                    </div>

                    {/* Evidence */}
                    <div>
                      <div className="label-tiny">Evidence</div>
                      <div style={{ marginTop: 4, display: 'flex', flexDirection: 'column', gap: 4 }}>
                        {sandbox?.evidence.length ? (
                          sandbox.evidence.map((file) => (
                            <div key={`${file.path}-${file.createdAt}`} className="card" style={{ padding: '8px 10px' }}>
                              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink)' }}>{file.path}</div>
                              <div style={{ marginTop: 2, whiteSpace: 'pre-wrap', fontSize: 11, color: 'var(--ink-3)' }}>{file.content}</div>
                            </div>
                          ))
                        ) : (
                          <div className="card dashed" style={{ padding: 8, fontSize: 11, textAlign: 'center' }}>
                            <span className="muted">No evidence files yet.</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Feature List */}
                <div className="card">
                  <div className="h-sm">Feature List</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 6 }}>
                    {features.map((feature) => (
                      <button
                        key={feature.id}
                        type="button"
                        onClick={() => setSelectedFeatureId(feature.id)}
                        className="card"
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          cursor: 'pointer',
                          border: 'none',
                          padding: '8px 10px',
                          background: selectedFeatureId === feature.id ? 'var(--ink)' : 'var(--surface)',
                          color: selectedFeatureId === feature.id ? 'var(--paper)' : 'var(--ink)',
                          borderRadius: 8,
                          fontFamily: 'inherit',
                          fontSize: 12,
                        }}
                      >
                        <div style={{ fontWeight: 700 }}>{feature.title}</div>
                        <div style={{ fontSize: 11, opacity: 0.75, marginTop: 1 }}>{feature.branch}</div>
                      </button>
                    ))}
                    {features.length === 0 && !isLoadingWorkspace ? (
                      <div className="card dashed" style={{ padding: 10, fontSize: 12, textAlign: 'center' }}>
                        <span className="muted">No features yet.</span>
                      </div>
                    ) : null}
                  </div>
                </div>

                {/* Repository Sync */}
                <div className="card">
                  <div className="h-sm">Repository Sync</div>
                  <div style={{ marginTop: 6, fontSize: 12, color: 'var(--ink-2)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div>Status: {repositoryState?.status ?? "unknown"}</div>
                    <div>Base branch: {repositoryState?.baseBranch ?? selectedProject?.defaultBranch ?? "main"}</div>
                    <div>Changed files: {repositoryState?.changedFiles ?? 0}</div>
                    <div>Dirty reason: {repositoryState?.dirtyReason ?? "clean"}</div>
                  </div>
                  <div className="card paper" style={{ marginTop: 8, padding: 10, fontSize: 11, color: 'var(--ink-2)' }}>
                    <div style={{ fontWeight: 600, color: 'var(--ink)' }}>Diff summary</div>
                    <div style={{ marginTop: 2 }}>{diffSummary?.summary ?? "No diff summary available."}</div>
                    <div className="muted" style={{ marginTop: 4, fontSize: 10 }}>
                      {diffSummary
                        ? `${diffSummary.addedFiles} added · ${diffSummary.modifiedFiles} modified · ${diffSummary.deletedFiles} deleted`
                        : "Create a feature workspace to see branch changes."}
                    </div>
                  </div>
                </div>
              </aside>
            </div>
          )}
        </div>
      )}
      </section>
    </main>
  );
}
