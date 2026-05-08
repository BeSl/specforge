"use client";

import { FormEvent, useEffect, useState } from "react";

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
    case "done":
      return "border-emerald-200 bg-emerald-50 text-emerald-800";
    case "active":
      return "border-blue-600 bg-blue-50 text-blue-900";
    case "stale":
      return "border-amber-300 bg-amber-50 text-amber-900";
    case "blocked":
      return "border-rose-300 bg-rose-50 text-rose-900";
    default:
      return "border-slate-200 bg-white text-slate-700";
  }
}

function statusTone(status: string) {
  switch (status) {
    case "done":
      return "bg-emerald-100 text-emerald-800";
    case "active":
      return "bg-blue-100 text-blue-800";
    case "running":
      return "bg-emerald-100 text-emerald-800";
    case "starting":
      return "bg-amber-100 text-amber-800";
    case "stopped":
      return "bg-slate-100 text-slate-700";
    case "stale":
      return "bg-amber-100 text-amber-800";
    case "blocked":
      return "bg-rose-100 text-rose-800";
    default:
      return "bg-slate-100 text-slate-700";
  }
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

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
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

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

  const selectedFeature = features.find((feature) => feature.id === selectedFeatureId) ?? features[0] ?? null;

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

  const currentProjectName = selectedProject?.name ?? "No project selected";
  const currentBranch = selectedFeature?.branch ?? selectedProject?.defaultBranch ?? "main";
  const currentStatus = selectedFeature?.status ?? "not started";
  const stageCards = selectedFeature?.stages ?? [];
  const specArtifacts = (selectedFeature?.artifacts ?? []).filter((artifact) => artifact.stage === "specification");
  const buildArtifacts = (selectedFeature?.artifacts ?? []).filter((artifact) => artifact.stage === "build_test");
  const releaseArtifacts = (selectedFeature?.artifacts ?? []).filter((artifact) => artifact.stage === "release_prep");
  const researchArtifacts = (selectedFeature?.artifacts ?? []).filter((artifact) => artifact.stage === "research");

  return (
    <main className="min-h-screen bg-slate-50 text-slate-950">
      <div className="grid min-h-screen grid-cols-[290px_1fr]">
        <aside className="border-r border-slate-200 bg-white px-5 py-6">
          <div className="mb-8">
            <div className="text-xl font-semibold tracking-tight">SpecForge</div>
            <div className="mt-1 text-sm text-slate-500">AI-first SDD control plane</div>
          </div>

          <nav className="space-y-2 text-sm">
            {navItems.map((item) => (
              <div
                key={item}
                className={item === "Stages" ? "rounded-xl bg-slate-900 px-4 py-3 text-white" : "rounded-xl px-4 py-3 text-slate-700 hover:bg-slate-100"}
              >
                {item}
              </div>
            ))}
          </nav>

          <div className="mt-8 border-t border-slate-200 pt-6">
            <div className="text-xs font-medium uppercase tracking-[0.16em] text-slate-500">Projects</div>
            <div className="mt-3 space-y-2">
              {projects.map((project) => (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => setSelectedProjectId(project.id)}
                  className={`block w-full rounded-xl border px-4 py-3 text-left transition ${selectedProjectId === project.id ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white hover:border-slate-400"}`}
                >
                  <div className="font-medium">{project.name}</div>
                  <div className="mt-1 text-xs opacity-80">
                    {project.defaultBranch} · {project.featureCount} feature{project.featureCount === 1 ? "" : "s"}
                  </div>
                </button>
              ))}
              {projects.length === 0 && !isLoadingProjects ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500">No projects yet.</div>
              ) : null}
            </div>
          </div>

          <form className="mt-8 space-y-3 border-t border-slate-200 pt-6" onSubmit={handleCreateProject}>
            <div className="text-xs font-medium uppercase tracking-[0.16em] text-slate-500">Create Project</div>
            <input
              value={projectForm.name}
              onChange={(event) => setProjectForm((current) => ({ ...current, name: event.target.value }))}
              placeholder="Project name"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-900"
            />
            <input
              value={projectForm.repositoryUrl}
              onChange={(event) => setProjectForm((current) => ({ ...current, repositoryUrl: event.target.value }))}
              placeholder="Repository URL"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-900"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                value={projectForm.defaultBranch}
                onChange={(event) => setProjectForm((current) => ({ ...current, defaultBranch: event.target.value }))}
                placeholder="main"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-900"
              />
              <input
                value={projectForm.projectType}
                onChange={(event) => setProjectForm((current) => ({ ...current, projectType: event.target.value }))}
                placeholder="web"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-900"
              />
            </div>
            <button type="submit" className="w-full rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white">
              Create Project
            </button>
          </form>
        </aside>

        <section className="space-y-6 p-6">
          <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <div className="text-xs font-medium uppercase tracking-[0.16em] text-slate-500">Current workspace</div>
                <div className="mt-1 text-2xl font-semibold tracking-tight">{currentProjectName}</div>
                <div className="mt-1 text-sm text-slate-500">
                  branch: {currentBranch} · project type: {selectedProject?.projectType ?? "n/a"}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white" type="button">
                  Run Sandbox
                </button>
                <button className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium" type="button">
                  Open Preview
                </button>
                <button className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium" type="button">
                  Create MR
                </button>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              <span className={`rounded-full px-3 py-1 font-medium ${statusTone(currentStatus)}`}>{currentStatus}</span>
              <span className="rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-700">
                {selectedFeature?.currentStage ?? "research"}
              </span>
              <span className="rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-700">
                {selectedFeature?.artifacts.length ?? 0} artifacts
              </span>
            </div>
          </header>

          {error ? <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div> : null}
          {notice ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</div> : null}

          <div className="grid gap-4 lg:grid-cols-4">
            {(stageCards.length > 0 ? stageCards : ["research", "specification", "build_test", "release_prep"].map((id) => ({ id, name: id, status: "not started", requiredArtifacts: [], artifactCount: 0, staleCount: 0, blockingIssues: [], lastUpdated: "" } as StageState))).map((stage) => (
              <div key={stage.id} className={`rounded-2xl border p-5 shadow-sm ${stageTone(stage.status)}`}>
                <div className="flex items-center justify-between gap-3">
                  <div className="font-semibold">{stage.name}</div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusTone(stage.status)}`}>{stage.status}</span>
                </div>
                <div className="mt-3 text-sm opacity-90">
                  {stage.artifactCount} artifact{stage.artifactCount === 1 ? "" : "s"}
                </div>
                <div className="mt-2 text-sm opacity-90">
                  stale: {stage.staleCount}
                  {stage.staleReason ? ` · ${stage.staleReason}` : ""}
                </div>
                <div className="mt-4 space-y-1 text-xs opacity-80">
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

          <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="text-sm font-semibold text-slate-900">Problem Statement</div>
                <p className="mt-3 text-sm leading-6 text-slate-600">
                  {selectedFeature?.problemStatement || "Select a feature or create one to start the Research stage."}
                </p>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="text-sm font-semibold text-slate-900">Specification Workspace</div>
                  <div className="mt-3 space-y-2 text-sm text-slate-600">
                    {specArtifacts.length > 0 ? (
                      specArtifacts.map((artifact) => (
                        <div key={artifact.id} className="rounded-xl border border-slate-200 px-3 py-2">
                          <div className="font-medium text-slate-900">{artifact.path}</div>
                          <div className="mt-1 text-xs">
                            {artifact.kind}
                            {artifact.stale ? ` · stale: ${artifact.staleReason ?? "yes"}` : ""}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="rounded-xl border border-dashed border-slate-300 p-4 text-slate-500">No spec artifacts yet.</div>
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="text-sm font-semibold text-slate-900">Architecture Decisions</div>
                  <div className="mt-3 space-y-2 text-sm text-slate-600">
                    {selectedFeature?.artifacts.some((artifact) => artifact.kind === "adr") ? (
                      selectedFeature.artifacts
                        .filter((artifact) => artifact.kind === "adr")
                        .map((artifact) => (
                          <div key={artifact.id} className="rounded-xl border border-slate-200 px-3 py-2">
                            {artifact.path}
                          </div>
                        ))
                    ) : (
                      <div className="rounded-xl border border-dashed border-slate-300 p-4 text-slate-500">No ADRs linked yet.</div>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid gap-4 lg:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="text-sm font-semibold text-slate-900">Research</div>
                  <div className="mt-3 space-y-2 text-sm text-slate-600">
                    {researchArtifacts.length > 0 ? researchArtifacts.map((artifact) => <div key={artifact.id}>{artifact.path}</div>) : <div>No research artifacts.</div>}
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="text-sm font-semibold text-slate-900">Build &amp; Test</div>
                  <div className="mt-3 space-y-2 text-sm text-slate-600">
                    {buildArtifacts.length > 0 ? buildArtifacts.map((artifact) => <div key={artifact.id}>{artifact.path}</div>) : <div>No sandbox evidence yet.</div>}
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="text-sm font-semibold text-slate-900">Release Prep</div>
                  <div className="mt-3 space-y-2 text-sm text-slate-600">
                    {releaseArtifacts.length > 0 ? releaseArtifacts.map((artifact) => <div key={artifact.id}>{artifact.path}</div>) : <div>No MR summary yet.</div>}
                  </div>
                </div>
              </div>
            </div>

            <aside className="space-y-6">
              <form className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" onSubmit={handleCreateFeature}>
                <div className="text-sm font-semibold text-slate-900">Create Feature</div>
                <div className="mt-3 space-y-3">
                  <input
                    value={featureForm.title}
                    onChange={(event) => setFeatureForm((current) => ({ ...current, title: event.target.value }))}
                    placeholder="Feature title"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-900"
                  />
                  <input
                    value={featureForm.shortName}
                    onChange={(event) => setFeatureForm((current) => ({ ...current, shortName: event.target.value }))}
                    placeholder="short-name"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-900"
                  />
                  <textarea
                    value={featureForm.problemStatement}
                    onChange={(event) => setFeatureForm((current) => ({ ...current, problemStatement: event.target.value }))}
                    placeholder="Problem statement"
                    rows={4}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-900"
                  />
                  <button type="submit" className="w-full rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white">
                    Create Feature
                  </button>
                </div>
              </form>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-semibold text-slate-900">Sandbox Panel</div>
                  <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusTone(sandbox?.status ?? "not started")}`}>
                    {sandbox?.status ?? "not created"}
                  </span>
                </div>
                <div className="mt-4 space-y-2 text-sm text-slate-600">
                  <div>Runtime: {sandbox?.provider ?? "Docker"}</div>
                  <div>Branch: {sandbox?.branch ?? currentBranch}</div>
                  <div>
                    Resource usage:{" "}
                    {sandbox
                      ? `${sandbox.resourceUsage.cpuPercent}% CPU · ${sandbox.resourceUsage.memoryMb} MB RAM · ${sandbox.resourceUsage.diskMb} MB disk`
                      : "n/a"}
                  </div>
                  <div>Artifacts: {selectedFeature?.artifacts.length ?? 0}</div>
                  <div>Jobs: {sandbox?.jobs.length ?? 0}</div>
                  <div>Evidence files: {sandbox?.evidence.length ?? 0}</div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleCreateSandbox}
                    disabled={!selectedFeature || isLoadingSandbox}
                    className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-medium text-white disabled:cursor-not-allowed disabled:bg-slate-400"
                  >
                    Create Sandbox
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSandboxAction("start")}
                    disabled={!sandbox || isLoadingSandbox}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Start
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSandboxAction("stop")}
                    disabled={!sandbox || isLoadingSandbox}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Stop
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSandboxAction("rebuild")}
                    disabled={!sandbox || isLoadingSandbox}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Rebuild
                  </button>
                  <button
                    type="button"
                    onClick={handleRunTest}
                    disabled={!sandbox || isLoadingSandbox}
                    className="rounded-xl border border-emerald-200 px-3 py-2 text-xs font-medium text-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Run Tests
                  </button>
                  <button
                    type="button"
                    onClick={handleDestroySandbox}
                    disabled={!sandbox || isLoadingSandbox}
                    className="rounded-xl border border-rose-200 px-3 py-2 text-xs font-medium text-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Destroy
                  </button>
                </div>
                <form className="mt-4 flex gap-2" onSubmit={handleRunCommand}>
                  <input
                    value={sandboxCommand}
                    onChange={(event) => setSandboxCommand(event.target.value)}
                    placeholder="Run command"
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-900"
                  />
                  <button
                    type="submit"
                    disabled={!sandbox || isLoadingSandbox}
                    className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-medium text-white disabled:cursor-not-allowed disabled:bg-slate-400"
                  >
                    Run
                  </button>
                </form>
                <div className="mt-4 space-y-3">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Preview URLs</div>
                    <div className="mt-2 space-y-1 text-sm text-slate-600">
                      {sandbox?.previewUrls.length ? (
                        sandbox.previewUrls.map((preview) => (
                          <a key={preview.url} href={preview.url} target="_blank" rel="noreferrer" className="block rounded-xl border border-slate-200 px-3 py-2 hover:border-slate-400">
                            <div className="font-medium text-slate-900">{preview.name}</div>
                            <div className="text-xs text-slate-500">{preview.url}</div>
                          </a>
                        ))
                      ) : (
                        <div className="rounded-xl border border-dashed border-slate-300 p-4 text-slate-500">No preview URLs yet.</div>
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Logs</div>
                    <div className="mt-2 max-h-40 space-y-2 overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                      {sandboxLogs.length > 0 ? (
                        sandboxLogs.map((log, index) => (
                          <div key={`${log.timestamp}-${index}`} className="flex gap-2">
                            <span className="shrink-0 font-medium text-slate-500">{log.stream}</span>
                            <span className="min-w-0 flex-1">{log.message}</span>
                          </div>
                        ))
                      ) : (
                        <div className="text-slate-500">No sandbox logs yet.</div>
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">Evidence</div>
                    <div className="mt-2 space-y-2 text-xs text-slate-600">
                      {sandbox?.evidence.length ? (
                        sandbox.evidence.map((file) => (
                          <div key={`${file.path}-${file.createdAt}`} className="rounded-xl border border-slate-200 bg-white px-3 py-2">
                            <div className="font-medium text-slate-900">{file.path}</div>
                            <div className="mt-1 whitespace-pre-wrap text-[11px] text-slate-500">{file.content}</div>
                          </div>
                        ))
                      ) : (
                        <div className="rounded-xl border border-dashed border-slate-300 p-4 text-slate-500">No evidence files yet.</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="text-sm font-semibold text-slate-900">Feature List</div>
                <div className="mt-3 space-y-2">
                  {features.map((feature) => (
                    <button
                      key={feature.id}
                      type="button"
                      onClick={() => setSelectedFeatureId(feature.id)}
                      className={`block w-full rounded-xl border px-4 py-3 text-left text-sm transition ${selectedFeatureId === feature.id ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white hover:border-slate-400"}`}
                    >
                      <div className="font-medium">{feature.title}</div>
                      <div className="mt-1 text-xs opacity-80">{feature.branch}</div>
                    </button>
                  ))}
                  {features.length === 0 && !isLoadingWorkspace ? (
                    <div className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500">No features yet.</div>
                  ) : null}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="text-sm font-semibold text-slate-900">Repository Sync</div>
                <div className="mt-3 space-y-2 text-sm text-slate-600">
                  <div>Status: {repositoryState?.status ?? "unknown"}</div>
                  <div>Base branch: {repositoryState?.baseBranch ?? selectedProject?.defaultBranch ?? "main"}</div>
                  <div>Changed files: {repositoryState?.changedFiles ?? 0}</div>
                  <div>Dirty reason: {repositoryState?.dirtyReason ?? "clean"}</div>
                </div>
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                  <div className="font-semibold text-slate-900">Diff summary</div>
                  <div className="mt-1">{diffSummary?.summary ?? "No diff summary available."}</div>
                  <div className="mt-2 text-slate-500">
                    {diffSummary ? `${diffSummary.addedFiles} added · ${diffSummary.modifiedFiles} modified · ${diffSummary.deletedFiles} deleted` : "Create a feature workspace to see branch changes."}
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </section>
      </div>
    </main>
  );
}
