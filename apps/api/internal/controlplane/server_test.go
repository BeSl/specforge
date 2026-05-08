package controlplane

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/specforge/specforge/apps/api/internal/git"
	"github.com/specforge/specforge/apps/api/internal/sandbox"
	sandboxproviders "github.com/specforge/specforge/packages/sandbox-providers"
)

func TestProjectsAndFeaturesFlow(t *testing.T) {
	t.Parallel()

	server := NewServer(NewStore())

	createProjectBody := bytes.NewBufferString(`{"name":"PayFlow API","repositoryUrl":"https://example.com/payflow.git","defaultBranch":"main","projectType":"api"}`)
	req := httptest.NewRequest(http.MethodPost, "/api/v1/projects", createProjectBody)
	rec := httptest.NewRecorder()
	server.Handler().ServeHTTP(rec, req)

	if rec.Code != http.StatusCreated {
		t.Fatalf("unexpected status: %d", rec.Code)
	}

	var project Project
	if err := json.Unmarshal(rec.Body.Bytes(), &project); err != nil {
		t.Fatalf("decode project: %v", err)
	}
	if project.ID == "" {
		t.Fatal("project id is empty")
	}

	req = httptest.NewRequest(http.MethodPost, "/api/v1/projects/"+project.ID+"/features", bytes.NewBufferString(`{"title":"Payment flow","shortName":"payment-flow","problemStatement":"Enable card checkout"}`))
	rec = httptest.NewRecorder()
	server.Handler().ServeHTTP(rec, req)

	if rec.Code != http.StatusCreated {
		t.Fatalf("unexpected feature status: %d", rec.Code)
	}

	var feature Feature
	if err := json.Unmarshal(rec.Body.Bytes(), &feature); err != nil {
		t.Fatalf("decode feature: %v", err)
	}
	if feature.ID == "" || feature.CurrentStage != "research" {
		t.Fatalf("unexpected feature payload: %+v", feature)
	}

	req = httptest.NewRequest(http.MethodGet, "/api/v1/projects/"+project.ID+"/features/"+feature.ID+"/stages", nil)
	rec = httptest.NewRecorder()
	server.Handler().ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("unexpected stage status: %d", rec.Code)
	}

	var stageEnvelope struct {
		Stages []StageState `json:"stages"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &stageEnvelope); err != nil {
		t.Fatalf("decode stages: %v", err)
	}
	if len(stageEnvelope.Stages) != 4 {
		t.Fatalf("unexpected stage count: %d", len(stageEnvelope.Stages))
	}
	if stageEnvelope.Stages[0].Status != "active" {
		t.Fatalf("unexpected research status: %q", stageEnvelope.Stages[0].Status)
	}
}

func TestListArtifactsAndWaiveStale(t *testing.T) {
	t.Parallel()

	server := NewServer(NewStore())
	project, err := server.store.CreateProject(CreateProjectRequest{Name: "Demo"})
	if err != nil {
		t.Fatal(err)
	}
	feature, err := server.store.CreateFeature(project.ID, CreateFeatureRequest{Title: "Checkout"})
	if err != nil {
		t.Fatal(err)
	}

	server.store.mu.Lock()
	record := server.store.projects[project.ID]
	featureRecord := record.features[feature.ID]
	for i := range featureRecord.feature.Artifacts {
		if featureRecord.feature.Artifacts[i].Path == "research.md" {
			featureRecord.feature.Artifacts[i].Stale = true
			featureRecord.feature.Artifacts[i].StaleReason = "research changed"
		}
	}
	record.features[feature.ID] = featureRecord
	server.store.mu.Unlock()

	req := httptest.NewRequest(http.MethodPost, "/api/v1/projects/"+project.ID+"/features/"+feature.ID+"/artifacts/art-1/waive-stale", bytes.NewBufferString(`{"actor":"alice","reason":"reviewed"}`))
	rec := httptest.NewRecorder()
	server.Handler().ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("unexpected waive status: %d body=%s", rec.Code, rec.Body.String())
	}

	req = httptest.NewRequest(http.MethodGet, "/api/v1/projects/"+project.ID+"/features/"+feature.ID+"/artifacts", nil)
	rec = httptest.NewRecorder()
	server.Handler().ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("unexpected artifact list status: %d", rec.Code)
	}
}

func TestOptionsSetsCorsHeaders(t *testing.T) {
	t.Parallel()

	server := NewServer(NewStore())
	req := httptest.NewRequest(http.MethodOptions, "/api/v1/projects", nil)
	req.Header.Set("Origin", "http://localhost:3000")
	rec := httptest.NewRecorder()

	server.Handler().ServeHTTP(rec, req)

	if rec.Code != http.StatusNoContent {
		t.Fatalf("unexpected status: %d", rec.Code)
	}
	if got := rec.Header().Get("Access-Control-Allow-Origin"); got != "http://localhost:3000" {
		t.Fatalf("unexpected allow origin: %q", got)
	}
}

func TestSandboxLifecycle(t *testing.T) {
	t.Parallel()

	server := NewServer(NewStore(), NewSandboxStore(sandbox.NewDockerSandboxProvider()))
	project, err := server.store.CreateProject(CreateProjectRequest{Name: "Demo"})
	if err != nil {
		t.Fatal(err)
	}
	feature, err := server.store.CreateFeature(project.ID, CreateFeatureRequest{Title: "Checkout"})
	if err != nil {
		t.Fatal(err)
	}

	req := httptest.NewRequest(http.MethodPost, "/api/v1/projects/"+project.ID+"/features/"+feature.ID+"/sandbox", bytes.NewBufferString(`{"branch":""}`))
	rec := httptest.NewRecorder()
	server.Handler().ServeHTTP(rec, req)
	if rec.Code != http.StatusCreated {
		t.Fatalf("unexpected create status: %d body=%s", rec.Code, rec.Body.String())
	}

	var sandboxState SandboxState
	if err := json.Unmarshal(rec.Body.Bytes(), &sandboxState); err != nil {
		t.Fatalf("decode sandbox: %v", err)
	}
	if sandboxState.Status != sandbox.StatusStopped {
		t.Fatalf("unexpected initial status: %q", sandboxState.Status)
	}

	req = httptest.NewRequest(http.MethodPost, "/api/v1/projects/"+project.ID+"/features/"+feature.ID+"/sandbox/start", nil)
	rec = httptest.NewRecorder()
	server.Handler().ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("unexpected start status: %d body=%s", rec.Code, rec.Body.String())
	}

	req = httptest.NewRequest(http.MethodGet, "/api/v1/projects/"+project.ID+"/features/"+feature.ID+"/sandbox/logs", nil)
	rec = httptest.NewRecorder()
	server.Handler().ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("unexpected logs status: %d body=%s", rec.Code, rec.Body.String())
	}

	var logsEnvelope struct {
		Logs []sandbox.LogEntry `json:"logs"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &logsEnvelope); err != nil {
		t.Fatalf("decode logs: %v", err)
	}
	if len(logsEnvelope.Logs) == 0 {
		t.Fatal("expected sandbox logs")
	}

	req = httptest.NewRequest(http.MethodGet, "/api/v1/projects/"+project.ID+"/features/"+feature.ID+"/sandbox/previews", nil)
	rec = httptest.NewRecorder()
	server.Handler().ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("unexpected previews status: %d body=%s", rec.Code, rec.Body.String())
	}

	req = httptest.NewRequest(http.MethodGet, "/api/v1/projects/"+project.ID+"/features/"+feature.ID+"/sandbox/jobs", nil)
	rec = httptest.NewRecorder()
	server.Handler().ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("unexpected jobs status: %d body=%s", rec.Code, rec.Body.String())
	}

	req = httptest.NewRequest(http.MethodGet, "/api/v1/projects/"+project.ID+"/features/"+feature.ID+"/sandbox/evidence", nil)
	rec = httptest.NewRecorder()
	server.Handler().ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("unexpected evidence status: %d body=%s", rec.Code, rec.Body.String())
	}
}

func TestSandboxTestCommandUsesPreset(t *testing.T) {
	t.Parallel()

	server := NewServer(NewStore(), NewSandboxStore(sandbox.NewDockerSandboxProvider()))
	project, err := server.store.CreateProject(CreateProjectRequest{Name: "Demo"})
	if err != nil {
		t.Fatal(err)
	}
	feature, err := server.store.CreateFeature(project.ID, CreateFeatureRequest{Title: "Checkout"})
	if err != nil {
		t.Fatal(err)
	}

	req := httptest.NewRequest(http.MethodPost, "/api/v1/projects/"+project.ID+"/features/"+feature.ID+"/sandbox", bytes.NewBufferString(`{"branch":"specforge/feat-1-checkout"}`))
	rec := httptest.NewRecorder()
	server.Handler().ServeHTTP(rec, req)
	if rec.Code != http.StatusCreated {
		t.Fatalf("unexpected create status: %d body=%s", rec.Code, rec.Body.String())
	}

	req = httptest.NewRequest(http.MethodPost, "/api/v1/projects/"+project.ID+"/features/"+feature.ID+"/sandbox/test", bytes.NewBufferString(`{"presetId":"android-test"}`))
	rec = httptest.NewRecorder()
	server.Handler().ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("unexpected test status: %d body=%s", rec.Code, rec.Body.String())
	}

	var state SandboxState
	if err := json.Unmarshal(rec.Body.Bytes(), &state); err != nil {
		t.Fatalf("decode state: %v", err)
	}
	if len(state.Evidence) == 0 {
		t.Fatal("expected evidence after test command")
	}
	if state.Evidence[0].Path != "test-report.md" {
		t.Fatalf("unexpected evidence path: %q", state.Evidence[0].Path)
	}

	req = httptest.NewRequest(http.MethodGet, "/api/v1/projects/"+project.ID+"/features/"+feature.ID+"/sandbox/presets", nil)
	rec = httptest.NewRecorder()
	server.Handler().ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("unexpected presets status: %d body=%s", rec.Code, rec.Body.String())
	}

	var presetsEnvelope struct {
		Presets []sandboxproviders.CommandPreset `json:"presets"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &presetsEnvelope); err != nil {
		t.Fatalf("decode presets: %v", err)
	}
	if len(presetsEnvelope.Presets) == 0 {
		t.Fatal("expected command presets")
	}
}

func TestGitStateAndDiffSummaryEndpoints(t *testing.T) {
	t.Parallel()

	gitRoot := t.TempDir()
	gitStore := NewGitStore(git.NewLocalFilesystemProvider(gitRoot))
	server := NewServer(NewStore())
	server.SetGitStore(gitStore)

	req := httptest.NewRequest(http.MethodPost, "/api/v1/projects", bytes.NewBufferString(`{"name":"Demo","defaultBranch":"main"}`))
	rec := httptest.NewRecorder()
	server.Handler().ServeHTTP(rec, req)
	if rec.Code != http.StatusCreated {
		t.Fatalf("create project: %d body=%s", rec.Code, rec.Body.String())
	}

	var project Project
	if err := json.Unmarshal(rec.Body.Bytes(), &project); err != nil {
		t.Fatalf("decode project: %v", err)
	}

	req = httptest.NewRequest(http.MethodPost, "/api/v1/projects/"+project.ID+"/features", bytes.NewBufferString(`{"title":"Payment flow","shortName":"payment-flow"}`))
	rec = httptest.NewRecorder()
	server.Handler().ServeHTTP(rec, req)
	if rec.Code != http.StatusCreated {
		t.Fatalf("create feature: %d body=%s", rec.Code, rec.Body.String())
	}

	var feature Feature
	if err := json.Unmarshal(rec.Body.Bytes(), &feature); err != nil {
		t.Fatalf("decode feature: %v", err)
	}

	req = httptest.NewRequest(http.MethodGet, "/api/v1/projects/"+project.ID+"/features/"+feature.ID+"/git-state", nil)
	rec = httptest.NewRecorder()
	server.Handler().ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("git state: %d body=%s", rec.Code, rec.Body.String())
	}

	var stateEnvelope struct {
		State git.RepositoryState `json:"state"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &stateEnvelope); err != nil {
		t.Fatalf("decode state: %v", err)
	}
	if stateEnvelope.State.Status == git.RepositoryStatusUnknown {
		t.Fatalf("unexpected git state: %+v", stateEnvelope.State)
	}

	req = httptest.NewRequest(http.MethodGet, "/api/v1/projects/"+project.ID+"/features/"+feature.ID+"/git-state/diff-summary", nil)
	rec = httptest.NewRecorder()
	server.Handler().ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("diff summary: %d body=%s", rec.Code, rec.Body.String())
	}

	var diffEnvelope struct {
		DiffSummary git.DiffSummary `json:"diffSummary"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &diffEnvelope); err != nil {
		t.Fatalf("decode diff summary: %v", err)
	}
	if diffEnvelope.DiffSummary.RepoID != project.ID {
		t.Fatalf("unexpected diff summary repo: %+v", diffEnvelope.DiffSummary)
	}
}
