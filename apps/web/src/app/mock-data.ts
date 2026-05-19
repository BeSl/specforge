export type Project = {
  id: string; name: string; repositoryUrl: string; defaultBranch: string;
  projectType: string; featureCount: number; createdAt: string; updatedAt: string;
};

export type Artifact = {
  id: string; path: string; kind: string; stage: string;
  stale: boolean; staleReason?: string;
  staleWaived: boolean; staleWaiverReason?: string;
  staleWaiverActor?: string; updatedAt: string;
};

export type StageState = {
  id: string; name: string; status: string;
  requiredArtifacts: string[]; artifactCount: number; staleCount: number;
  staleReason?: string; blockingIssues: string[]; lastUpdated: string;
};

export type Feature = {
  id: string; projectId: string; title: string; shortName: string;
  branch: string; status: string; currentStage: string;
  problemStatement?: string;
  artifacts: Artifact[]; stages: StageState[];
  createdAt: string; updatedAt: string;
};

export type SandboxPreviewUrl = { name: string; url: string };
export type SandboxResourceUsage = { cpuPercent: number; memoryMb: number; diskMb: number };
export type SandboxLog = { timestamp: string; stream: string; message: string };
export type SandboxEvidence = { path: string; content: string; createdAt: string };
export type CommandPreset = { id: string; name: string; command: string; platform: string; description: string };
export type RepositoryState = {
  repoId: string; branch: string; baseBranch: string; status: string;
  isDirty: boolean; isConflicted: boolean; dirtyReason?: string;
  conflictReason?: string; changedFiles: number; addedFiles: number;
  modifiedFiles: number; deletedFiles: number; summary: string; checkedAt: string;
};
export type SandboxState = {
  id: string; projectId: string; featureId: string; branch: string; status: string;
  provider: string; previewUrls: SandboxPreviewUrl[];
  resourceUsage: SandboxResourceUsage;
  jobs: SandboxJob[]; evidence: SandboxEvidence[];
  createdAt: string; updatedAt: string;
};
export type SandboxJob = {
  id: string; kind: string; status: string; projectId: string; featureId: string;
  environmentId: string; branch: string; command?: string; presetId?: string;
  message?: string; error?: string; evidence: SandboxEvidence[];
  createdAt: string; startedAt: string; finishedAt: string;
};
export type DiffSummary = {
  repoId: string; baseBranch: string; compareBranch: string;
  addedFiles: number; modifiedFiles: number; deletedFiles: number;
  changes: { path: string; kind: string; bytes: number; preview?: string }[];
  summary: string; generatedAt: string;
};

type ApiList<T> = { [key: string]: T[] };
type ProjectInput = { name?: string; repositoryUrl?: string; defaultBranch?: string; projectType?: string };
type FeatureInput = { title?: string; shortName?: string; problemStatement?: string };
type SandboxInput = { branch?: string; command?: string; presetId?: string };

const now = () => new Date().toISOString();

let projectCounter = 0;
let featureCounter = 0;
let sandboxCounter = 0;

const demoProjects: Project[] = [];
const demoFeatures = new Map<string, Feature[]>();
const demoSandboxes = new Map<string, SandboxState>();
const demoLogs = new Map<string, SandboxLog[]>();

export const MOCK_PRESETS: CommandPreset[] = [
  { id: "preset_web_test", name: "Run Web Tests", command: "npm test", platform: "web", description: "Run all web test suites" },
  { id: "preset_web_lint", name: "Lint Check", command: "npm run lint", platform: "web", description: "Run ESLint and Prettier" },
  { id: "preset_web_build", name: "Build Check", command: "npm run build", platform: "web", description: "Verify production build compiles" },
];

function parseBody<T extends object>(init?: RequestInit): Partial<T> {
  if (typeof init?.body !== "string") return {};
  try {
    const parsed = JSON.parse(init.body) as Partial<T>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function createStages(): StageState[] {
  return [
    { id: "research", name: "research", status: "active", requiredArtifacts: [], artifactCount: 0, staleCount: 0, blockingIssues: [], lastUpdated: now() },
    { id: "specification", name: "specification", status: "default", requiredArtifacts: [], artifactCount: 0, staleCount: 0, blockingIssues: [], lastUpdated: "" },
    { id: "build_test", name: "build_test", status: "default", requiredArtifacts: [], artifactCount: 0, staleCount: 0, blockingIssues: [], lastUpdated: "" },
    { id: "release_prep", name: "release_prep", status: "default", requiredArtifacts: [], artifactCount: 0, staleCount: 0, blockingIssues: [], lastUpdated: "" },
  ];
}

function findProject(projectId: string): Project | undefined {
  return demoProjects.find((project) => project.id === projectId);
}

function findFeature(projectId: string, featureId: string): Feature | undefined {
  return demoFeatures.get(projectId)?.find((feature) => feature.id === featureId);
}

function pushLog(featureId: string, message: string, stream = "info") {
  const logs = demoLogs.get(featureId) ?? [];
  demoLogs.set(featureId, [{ timestamp: now(), stream, message }, ...logs].slice(0, 20));
}

function createProject(init?: RequestInit): Project {
  const body = parseBody<ProjectInput>(init);
  const createdAt = now();
  const name = body.name?.trim() || "untitled-project";
  const project: Project = {
    id: `proj_demo_${++projectCounter}`,
    name,
    repositoryUrl: body.repositoryUrl?.trim() || "https://github.com/example/untitled-project",
    defaultBranch: body.defaultBranch?.trim() || "main",
    projectType: body.projectType?.trim() || "web",
    featureCount: 0,
    createdAt,
    updatedAt: createdAt,
  };
  demoProjects.unshift(project);
  demoFeatures.set(project.id, []);
  return project;
}

function createFeature(projectId: string, init?: RequestInit): Feature | null {
  const project = findProject(projectId);
  if (!project) return null;
  const body = parseBody<FeatureInput>(init);
  const createdAt = now();
  const title = body.title?.trim() || "New Feature";
  const shortName = body.shortName?.trim() || title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "feature";
  const feature: Feature = {
    id: `feat_demo_${++featureCounter}`,
    projectId,
    title,
    shortName,
    branch: `feat/${shortName}`,
    status: "active",
    currentStage: "research",
    problemStatement: body.problemStatement?.trim() || "Describe the problem this feature should solve.",
    artifacts: [],
    stages: createStages(),
    createdAt,
    updatedAt: createdAt,
  };
  const features = demoFeatures.get(projectId) ?? [];
  demoFeatures.set(projectId, [feature, ...features]);
  project.featureCount += 1;
  project.updatedAt = createdAt;
  return feature;
}

function createSandbox(projectId: string, featureId: string, init?: RequestInit): SandboxState | null {
  const feature = findFeature(projectId, featureId);
  if (!feature) return null;
  const body = parseBody<SandboxInput>(init);
  const createdAt = now();
  const sandbox: SandboxState = {
    id: `sbx_demo_${++sandboxCounter}`,
    projectId,
    featureId,
    branch: body.branch?.trim() || feature.branch,
    status: "running",
    provider: "Docker",
    previewUrls: [{ name: "Local Preview", url: `https://${feature.shortName}.preview.local` }],
    resourceUsage: { cpuPercent: 18, memoryMb: 192, diskMb: 840 },
    jobs: [],
    evidence: [],
    createdAt,
    updatedAt: createdAt,
  };
  demoSandboxes.set(featureId, sandbox);
  pushLog(featureId, "Container prepared and started");
  return sandbox;
}

function updateSandbox(projectId: string, featureId: string, action: string, init?: RequestInit): SandboxState | null {
  const sandbox = demoSandboxes.get(featureId) ?? createSandbox(projectId, featureId, init);
  if (!sandbox) return null;
  const timestamp = now();
  if (action === "destroy") {
    demoSandboxes.delete(featureId);
    pushLog(featureId, "Container destroyed", "warn");
    return null;
  }
  if (action === "stop") sandbox.status = "stopped";
  if (action === "start" || action === "rebuild") sandbox.status = "running";
  if (action === "rebuild") pushLog(featureId, "Container rebuilt from project settings");
  if (action === "test") {
    sandbox.status = "running";
    sandbox.evidence = [{ path: "test-output.txt", content: "PASS demo.test.ts (6 tests, 0 failed)\nAll tests passed.", createdAt: timestamp }, ...sandbox.evidence];
    pushLog(featureId, "Test suite completed successfully");
  }
  if (action === "run-command") {
    const body = parseBody<SandboxInput>(init);
    pushLog(featureId, `Command completed: ${body.command?.trim() || "npm test"}`);
  }
  if (action === "start") pushLog(featureId, "Container started");
  if (action === "stop") pushLog(featureId, "Container stopped", "warn");
  sandbox.updatedAt = timestamp;
  return sandbox;
}

function repositoryState(projectId: string, feature: Feature): RepositoryState {
  return {
    repoId: projectId,
    branch: feature.branch,
    baseBranch: findProject(projectId)?.defaultBranch ?? "main",
    status: "clean",
    isDirty: false,
    isConflicted: false,
    changedFiles: 3,
    addedFiles: 2,
    modifiedFiles: 1,
    deletedFiles: 0,
    summary: `Prepared workspace for ${feature.title}.`,
    checkedAt: now(),
  };
}

function diffSummary(projectId: string, feature: Feature): DiffSummary {
  return {
    repoId: projectId,
    baseBranch: findProject(projectId)?.defaultBranch ?? "main",
    compareBranch: feature.branch,
    addedFiles: 2,
    modifiedFiles: 1,
    deletedFiles: 0,
    changes: [
      { path: `spec/${feature.shortName}.md`, kind: "added", bytes: 1200 },
      { path: `research/${feature.shortName}.md`, kind: "added", bytes: 900 },
      { path: ".specforge/session.json", kind: "modified", bytes: 320 },
    ],
    summary: `Initial SpecForge workspace prepared for ${feature.title}.`,
    generatedAt: now(),
  };
}

export function getMockData<T>(path: string, init?: RequestInit): { data: T; delay?: number } | null {
  const method = init?.method?.toUpperCase() ?? "GET";

  if (path === "/api/v1/projects" && method === "POST") {
    return { data: createProject(init) as unknown as T, delay: 250 };
  }

  if (path === "/api/v1/projects") {
    return { data: { projects: demoProjects } as ApiList<Project> as unknown as T, delay: 250 };
  }

  const projectMatch = path.match(/^\/api\/v1\/projects\/(proj_\w+)$/);
  if (projectMatch) {
    const project = findProject(projectMatch[1]);
    return project ? { data: project as unknown as T, delay: 150 } : null;
  }

  const featuresMatch = path.match(/^\/api\/v1\/projects\/(proj_\w+)\/features$/);
  if (featuresMatch && method === "POST") {
    const feature = createFeature(featuresMatch[1], init);
    return feature ? { data: feature as unknown as T, delay: 250 } : null;
  }
  if (featuresMatch) {
    return { data: { features: demoFeatures.get(featuresMatch[1]) ?? [] } as ApiList<Feature> as unknown as T, delay: 250 };
  }

  const sandboxMatch = path.match(/^\/api\/v1\/projects\/(proj_\w+)\/features\/(feat_\w+)\/sandbox$/);
  if (sandboxMatch && method === "POST") {
    const sandbox = createSandbox(sandboxMatch[1], sandboxMatch[2], init);
    return sandbox ? { data: sandbox as unknown as T, delay: 250 } : null;
  }
  if (sandboxMatch) {
    const sandbox = demoSandboxes.get(sandboxMatch[2]);
    return sandbox ? { data: sandbox as unknown as T, delay: 150 } : null;
  }

  const sandboxActionMatch = path.match(/^\/api\/v1\/projects\/(proj_\w+)\/features\/(feat_\w+)\/sandbox\/(start|stop|rebuild|test|run-command|destroy)$/);
  if (sandboxActionMatch && method === "POST") {
    const sandbox = updateSandbox(sandboxActionMatch[1], sandboxActionMatch[2], sandboxActionMatch[3], init);
    return { data: sandbox as unknown as T, delay: 250 };
  }

  const logsMatch = path.match(/^\/api\/v1\/projects\/(proj_\w+)\/features\/(feat_\w+)\/sandbox\/logs$/);
  if (logsMatch) {
    return { data: { logs: demoLogs.get(logsMatch[2]) ?? [] } as unknown as T, delay: 150 };
  }

  if (path.includes("/sandbox/presets")) {
    return { data: { presets: MOCK_PRESETS } as unknown as T, delay: 100 };
  }

  const stateMatch = path.match(/^\/api\/v1\/projects\/(proj_\w+)\/features\/(feat_\w+)\/git-state$/);
  if (stateMatch) {
    const feature = findFeature(stateMatch[1], stateMatch[2]);
    return feature ? { data: { state: repositoryState(stateMatch[1], feature) } as unknown as T, delay: 150 } : null;
  }

  const diffMatch = path.match(/^\/api\/v1\/projects\/(proj_\w+)\/features\/(feat_\w+)\/git-state\/diff-summary$/);
  if (diffMatch) {
    const feature = findFeature(diffMatch[1], diffMatch[2]);
    return feature ? { data: { diffSummary: diffSummary(diffMatch[1], feature) } as unknown as T, delay: 150 } : null;
  }

  return null;
}

let _onDemoMode: (() => void) | null = null;

export function registerDemoModeCallback(fn: (() => void) | null) {
  _onDemoMode = fn;
}

export function triggerDemoMode(): void {
  _onDemoMode?.();
}
