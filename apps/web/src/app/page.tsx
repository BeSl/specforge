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

export default function Home() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [features, setFeatures] = useState<Feature[]>([]);
  const [selectedFeatureId, setSelectedFeatureId] = useState<string | null>(null);
  const [projectForm, setProjectForm] = useState<CreateProjectForm>(initialProjectForm);
  const [featureForm, setFeatureForm] = useState<CreateFeatureForm>(initialFeatureForm);
  const [isLoadingProjects, setIsLoadingProjects] = useState(true);
  const [isLoadingWorkspace, setIsLoadingWorkspace] = useState(false);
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
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create feature");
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
                  <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusTone(selectedFeature?.stages.find((stage) => stage.id === "build_test")?.status ?? "not started")}`}>
                    {selectedFeature?.stages.find((stage) => stage.id === "build_test")?.status ?? "not started"}
                  </span>
                </div>
                <div className="mt-4 space-y-2 text-sm text-slate-600">
                  <div>Runtime: {selectedProject ? "Docker" : "n/a"}</div>
                  <div>Preview: {selectedFeature ? "derived from API data" : "n/a"}</div>
                  <div>Artifacts: {selectedFeature?.artifacts.length ?? 0}</div>
                  <div>Stale items: {selectedFeature?.stages.reduce((total, stage) => total + stage.staleCount, 0) ?? 0}</div>
                </div>
                <pre className="mt-5 overflow-hidden rounded-xl bg-slate-950 p-4 text-xs leading-5 text-emerald-300">
{selectedFeature ? `$ ${selectedFeature.branch}
${selectedFeature.currentStage} stage is ${selectedFeature.status}
${selectedFeature.artifacts.length} tracked artifacts` : "$ select a project to inspect its sandbox state"}
                </pre>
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
                <div className="text-sm font-semibold text-slate-900">Platform Scope</div>
                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full bg-emerald-100 px-3 py-1 font-medium text-emerald-800">Web</span>
                  <span className="rounded-full bg-emerald-100 px-3 py-1 font-medium text-emerald-800">API</span>
                  <span className="rounded-full bg-emerald-100 px-3 py-1 font-medium text-emerald-800">Android</span>
                  <span className="rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-700">iOS out</span>
                  <span className="rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-700">macOS out</span>
                </div>
              </div>
            </aside>
          </div>
        </section>
      </div>
    </main>
  );
}
