package controlplane

import (
	"encoding/json"
	"errors"
	"net/http"
	"strings"

	sandboxproviders "github.com/specforge/specforge/packages/sandbox-providers"
	sdd "github.com/specforge/specforge/packages/sdd-core"
)

type Server struct {
	store   *Store
	git     *GitStore
	sandbox *SandboxStore
	mux     *http.ServeMux
}

func NewServer(store *Store, sandboxStore ...*SandboxStore) *Server {
	var currentSandbox *SandboxStore
	if len(sandboxStore) > 0 {
		currentSandbox = sandboxStore[0]
	}
	s := &Server{
		store:   store,
		git:     nil,
		sandbox: currentSandbox,
		mux:     http.NewServeMux(),
	}
	s.routes()
	return s
}

func (s *Server) SetGitStore(gitStore *GitStore) {
	s.git = gitStore
}

func (s *Server) Handler() http.Handler {
	return s
}

func (s *Server) routes() {
	s.mux.HandleFunc("/healthz", s.handleHealth)
	s.mux.HandleFunc("/api/v1/stages", s.handleStages)
	s.mux.HandleFunc("/api/v1/projects", s.handleProjects)
	s.mux.HandleFunc("/api/v1/projects/", s.handleProjectNested)
}

func (s *Server) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	setCORSHeaders(w, r)
	if r.Method == http.MethodOptions {
		w.WriteHeader(http.StatusNoContent)
		return
	}
	s.mux.ServeHTTP(w, r)
}

func (s *Server) handleHealth(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, map[string]string{
		"status":  "ok",
		"service": "specforge-api",
	})
}

func (s *Server) handleStages(w http.ResponseWriter, r *http.Request) {
	stages := sdd.AllStages()
	items := make([]map[string]string, 0, len(stages))
	for _, stage := range stages {
		items = append(items, map[string]string{
			"id":   string(stage),
			"name": stageName(stage),
		})
	}
	writeJSON(w, http.StatusOK, map[string]any{"stages": items})
}

func (s *Server) handleProjects(w http.ResponseWriter, r *http.Request) {
	switch r.Method {
	case http.MethodGet:
		writeJSON(w, http.StatusOK, map[string]any{"projects": s.store.ListProjects()})
	case http.MethodPost:
		var req CreateProjectRequest
		if err := decodeJSON(r, &req); err != nil {
			writeError(w, http.StatusBadRequest, err)
			return
		}
		project, err := s.store.CreateProject(req)
		if err != nil {
			writeError(w, http.StatusBadRequest, err)
			return
		}
		if s.git != nil {
			if err := s.git.EnsureProject(project.ID, project.DefaultBranch); err != nil {
				s.store.DeleteProject(project.ID)
				writeError(w, http.StatusBadRequest, err)
				return
			}
		}
		writeJSON(w, http.StatusCreated, project)
	default:
		writeError(w, http.StatusMethodNotAllowed, errors.New("method not allowed"))
	}
}

func (s *Server) handleProjectNested(w http.ResponseWriter, r *http.Request) {
	path := strings.TrimPrefix(r.URL.Path, "/api/v1/projects/")
	path = strings.Trim(path, "/")
	if path == "" {
		writeError(w, http.StatusNotFound, errors.New("not found"))
		return
	}

	segments := strings.Split(path, "/")
	projectID := segments[0]
	if len(segments) == 1 {
		if r.Method != http.MethodGet {
			writeError(w, http.StatusMethodNotAllowed, errors.New("method not allowed"))
			return
		}
		project, ok := s.store.GetProject(projectID)
		if !ok {
			writeError(w, http.StatusNotFound, errors.New("project not found"))
			return
		}
		writeJSON(w, http.StatusOK, project)
		return
	}

	if segments[1] != "features" {
		writeError(w, http.StatusNotFound, errors.New("not found"))
		return
	}

	if len(segments) == 2 {
		switch r.Method {
		case http.MethodGet:
			features, ok := s.store.ListFeatures(projectID)
			if !ok {
				writeError(w, http.StatusNotFound, errors.New("project not found"))
				return
			}
			writeJSON(w, http.StatusOK, map[string]any{"features": features})
		case http.MethodPost:
			var req CreateFeatureRequest
			if err := decodeJSON(r, &req); err != nil {
				writeError(w, http.StatusBadRequest, err)
				return
			}
			feature, err := s.store.CreateFeature(projectID, req)
			if err != nil {
				writeError(w, http.StatusBadRequest, err)
				return
			}
			if s.git != nil {
				project, ok := s.store.GetProject(projectID)
				if !ok {
					s.store.DeleteFeature(projectID, feature.ID)
					writeError(w, http.StatusNotFound, errors.New("project not found"))
					return
				}
				if err := s.git.CreateFeatureWorkspace(projectID, feature, project.DefaultBranch); err != nil {
					s.store.DeleteFeature(projectID, feature.ID)
					writeError(w, http.StatusBadRequest, err)
					return
				}
			}
			writeJSON(w, http.StatusCreated, feature)
		default:
			writeError(w, http.StatusMethodNotAllowed, errors.New("method not allowed"))
		}
		return
	}

	if len(segments) < 4 {
		writeError(w, http.StatusNotFound, errors.New("not found"))
		return
	}

	featureID := segments[2]
	switch segments[3] {
	case "sandbox":
		s.handleSandbox(w, r, projectID, featureID, segments[4:])
	case "git-state":
		s.handleGitState(w, r, projectID, featureID, segments[4:])
	case "stages":
		if r.Method != http.MethodGet {
			writeError(w, http.StatusMethodNotAllowed, errors.New("method not allowed"))
			return
		}
		stages, ok := s.store.ListStages(projectID, featureID)
		if !ok {
			writeError(w, http.StatusNotFound, errors.New("feature not found"))
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{"stages": stages})
	case "artifacts":
		if len(segments) == 4 {
			if r.Method != http.MethodGet {
				writeError(w, http.StatusMethodNotAllowed, errors.New("method not allowed"))
				return
			}
			artifacts, ok := s.store.ListArtifacts(projectID, featureID)
			if !ok {
				writeError(w, http.StatusNotFound, errors.New("feature not found"))
				return
			}
			writeJSON(w, http.StatusOK, map[string]any{"artifacts": artifacts})
			return
		}
		if len(segments) == 6 && segments[5] == "waive-stale" {
			if r.Method != http.MethodPost {
				writeError(w, http.StatusMethodNotAllowed, errors.New("method not allowed"))
				return
			}
			var req WaiveStaleRequest
			if err := decodeJSON(r, &req); err != nil {
				writeError(w, http.StatusBadRequest, err)
				return
			}
			artifact, err := s.store.WaiveStale(projectID, featureID, segments[4], req)
			if err != nil {
				writeError(w, http.StatusBadRequest, err)
				return
			}
			writeJSON(w, http.StatusOK, artifact)
			return
		}
		writeError(w, http.StatusNotFound, errors.New("not found"))
	default:
		writeError(w, http.StatusNotFound, errors.New("not found"))
	}
}

func (s *Server) handleSandbox(w http.ResponseWriter, r *http.Request, projectID, featureID string, segments []string) {
	if s.sandbox == nil {
		writeError(w, http.StatusServiceUnavailable, errors.New("sandbox provider unavailable"))
		return
	}

	switch {
	case len(segments) == 0:
		switch r.Method {
		case http.MethodGet:
			state, ok := s.sandbox.Current(projectID, featureID)
			if !ok {
				writeError(w, http.StatusNotFound, errors.New("sandbox not found"))
				return
			}
			writeJSON(w, http.StatusOK, state)
		case http.MethodPost:
			var req CreateSandboxRequest
			if err := decodeJSON(r, &req); err != nil {
				writeError(w, http.StatusBadRequest, err)
				return
			}
			branch := strings.TrimSpace(req.Branch)
			if branch == "" {
				feature, ok := s.store.GetFeature(projectID, featureID)
				if !ok {
					writeError(w, http.StatusNotFound, errors.New("feature not found"))
					return
				}
				branch = feature.Branch
			}
			state, err := s.sandbox.Create(projectID, featureID, branch)
			if err != nil {
				writeError(w, http.StatusBadRequest, err)
				return
			}
			writeJSON(w, http.StatusCreated, state)
		default:
			writeError(w, http.StatusMethodNotAllowed, errors.New("method not allowed"))
		}
	case len(segments) == 1:
		switch segments[0] {
		case "start":
			if r.Method != http.MethodPost {
				writeError(w, http.StatusMethodNotAllowed, errors.New("method not allowed"))
				return
			}
			if err := s.sandbox.Start(projectID, featureID); err != nil {
				writeError(w, http.StatusBadRequest, err)
				return
			}
			state, ok := s.sandbox.Current(projectID, featureID)
			if !ok {
				writeError(w, http.StatusInternalServerError, errors.New("sandbox not found after start"))
				return
			}
			writeJSON(w, http.StatusOK, state)
		case "stop":
			if r.Method != http.MethodPost {
				writeError(w, http.StatusMethodNotAllowed, errors.New("method not allowed"))
				return
			}
			if err := s.sandbox.Stop(projectID, featureID); err != nil {
				writeError(w, http.StatusBadRequest, err)
				return
			}
			state, ok := s.sandbox.Current(projectID, featureID)
			if !ok {
				writeError(w, http.StatusInternalServerError, errors.New("sandbox not found after stop"))
				return
			}
			writeJSON(w, http.StatusOK, state)
		case "rebuild":
			if r.Method != http.MethodPost {
				writeError(w, http.StatusMethodNotAllowed, errors.New("method not allowed"))
				return
			}
			if err := s.sandbox.Rebuild(projectID, featureID); err != nil {
				writeError(w, http.StatusBadRequest, err)
				return
			}
			state, ok := s.sandbox.Current(projectID, featureID)
			if !ok {
				writeError(w, http.StatusInternalServerError, errors.New("sandbox not found after rebuild"))
				return
			}
			writeJSON(w, http.StatusOK, state)
		case "destroy":
			if r.Method != http.MethodPost {
				writeError(w, http.StatusMethodNotAllowed, errors.New("method not allowed"))
				return
			}
			if err := s.sandbox.Destroy(projectID, featureID); err != nil {
				writeError(w, http.StatusBadRequest, err)
				return
			}
			w.WriteHeader(http.StatusNoContent)
		case "logs":
			if r.Method != http.MethodGet {
				writeError(w, http.StatusMethodNotAllowed, errors.New("method not allowed"))
				return
			}
			logs, err := s.sandbox.Logs(projectID, featureID)
			if err != nil {
				writeError(w, http.StatusBadRequest, err)
				return
			}
			writeJSON(w, http.StatusOK, map[string]any{"logs": logs})
		case "previews":
			if r.Method != http.MethodGet {
				writeError(w, http.StatusMethodNotAllowed, errors.New("method not allowed"))
				return
			}
			state, ok := s.sandbox.Current(projectID, featureID)
			if !ok {
				writeError(w, http.StatusNotFound, errors.New("sandbox not found"))
				return
			}
			writeJSON(w, http.StatusOK, map[string]any{"previewUrls": state.PreviewURLs})
		case "run-command":
			if r.Method != http.MethodPost {
				writeError(w, http.StatusMethodNotAllowed, errors.New("method not allowed"))
				return
			}
			var req SandboxActionRequest
			if err := decodeJSON(r, &req); err != nil {
				writeError(w, http.StatusBadRequest, err)
				return
			}
			if err := s.sandbox.RunCommand(projectID, featureID, req.Command); err != nil {
				writeError(w, http.StatusBadRequest, err)
				return
			}
			state, ok := s.sandbox.Current(projectID, featureID)
			if !ok {
				writeError(w, http.StatusInternalServerError, errors.New("sandbox not found after command"))
				return
			}
			writeJSON(w, http.StatusOK, state)
		case "test":
			if r.Method != http.MethodPost {
				writeError(w, http.StatusMethodNotAllowed, errors.New("method not allowed"))
				return
			}
			var req SandboxTestRequest
			if err := decodeJSON(r, &req); err != nil {
				writeError(w, http.StatusBadRequest, err)
				return
			}
			command := strings.TrimSpace(req.Command)
			if command == "" {
				command = defaultTestCommand(req.PresetID)
			}
			if command == "" {
				writeError(w, http.StatusBadRequest, errors.New("command or presetId is required"))
				return
			}
			if err := s.sandbox.RunCommand(projectID, featureID, command); err != nil {
				writeError(w, http.StatusBadRequest, err)
				return
			}
			state, ok := s.sandbox.Current(projectID, featureID)
			if !ok {
				writeError(w, http.StatusInternalServerError, errors.New("sandbox not found after test command"))
				return
			}
			writeJSON(w, http.StatusOK, state)
		case "jobs":
			if r.Method != http.MethodGet {
				writeError(w, http.StatusMethodNotAllowed, errors.New("method not allowed"))
				return
			}
			jobs, err := s.sandbox.Jobs(projectID, featureID)
			if err != nil {
				writeError(w, http.StatusBadRequest, err)
				return
			}
			writeJSON(w, http.StatusOK, map[string]any{"jobs": jobs})
		case "evidence":
			if r.Method != http.MethodGet {
				writeError(w, http.StatusMethodNotAllowed, errors.New("method not allowed"))
				return
			}
			evidence, err := s.sandbox.Evidence(projectID, featureID)
			if err != nil {
				writeError(w, http.StatusBadRequest, err)
				return
			}
			writeJSON(w, http.StatusOK, map[string]any{"evidence": evidence})
		case "presets":
			if r.Method != http.MethodGet {
				writeError(w, http.StatusMethodNotAllowed, errors.New("method not allowed"))
				return
			}
			writeJSON(w, http.StatusOK, map[string]any{"presets": sandboxproviders.DefaultCommandPresets()})
		default:
			writeError(w, http.StatusNotFound, errors.New("not found"))
		}
	default:
		writeError(w, http.StatusNotFound, errors.New("not found"))
	}
}

func (s *Server) handleGitState(w http.ResponseWriter, r *http.Request, projectID, featureID string, segments []string) {
	if s.git == nil {
		writeError(w, http.StatusServiceUnavailable, errors.New("git provider unavailable"))
		return
	}

	if len(segments) == 0 {
		if r.Method != http.MethodGet {
			writeError(w, http.StatusMethodNotAllowed, errors.New("method not allowed"))
			return
		}
		project, ok := s.store.GetProject(projectID)
		if !ok {
			writeError(w, http.StatusNotFound, errors.New("project not found"))
			return
		}
		feature, ok := s.store.GetFeature(projectID, featureID)
		if !ok {
			writeError(w, http.StatusNotFound, errors.New("feature not found"))
			return
		}
		state, err := s.git.RepositoryState(projectID, project.DefaultBranch, feature.Branch)
		if err != nil {
			writeError(w, http.StatusBadRequest, err)
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{"state": state})
		return
	}

	if len(segments) == 1 && segments[0] == "diff-summary" {
		if r.Method != http.MethodGet {
			writeError(w, http.StatusMethodNotAllowed, errors.New("method not allowed"))
			return
		}
		project, ok := s.store.GetProject(projectID)
		if !ok {
			writeError(w, http.StatusNotFound, errors.New("project not found"))
			return
		}
		feature, ok := s.store.GetFeature(projectID, featureID)
		if !ok {
			writeError(w, http.StatusNotFound, errors.New("feature not found"))
			return
		}
		diff, err := s.git.DiffSummary(projectID, project.DefaultBranch, feature.Branch)
		if err != nil {
			writeError(w, http.StatusBadRequest, err)
			return
		}
		writeJSON(w, http.StatusOK, map[string]any{"diffSummary": diff})
		return
	}

	writeError(w, http.StatusNotFound, errors.New("not found"))
}

func decodeJSON(r *http.Request, dst any) error {
	dec := json.NewDecoder(r.Body)
	dec.DisallowUnknownFields()
	return dec.Decode(dst)
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func writeError(w http.ResponseWriter, status int, err error) {
	writeJSON(w, status, map[string]any{
		"error": map[string]string{
			"message": err.Error(),
		},
	})
}

func setCORSHeaders(w http.ResponseWriter, r *http.Request) {
	origin := r.Header.Get("Origin")
	if origin == "" {
		return
	}

	w.Header().Set("Access-Control-Allow-Origin", origin)
	w.Header().Set("Vary", "Origin")
	w.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
}

func defaultTestCommand(presetID string) string {
	for _, preset := range sandboxproviders.DefaultCommandPresets() {
		if preset.ID == presetID {
			if strings.Contains(strings.ToLower(preset.Name), "test") || strings.Contains(strings.ToLower(preset.Command), "test") {
				return preset.Command
			}
		}
	}
	for _, preset := range sandboxproviders.DefaultCommandPresets() {
		if strings.Contains(strings.ToLower(preset.Name), "test") {
			return preset.Command
		}
	}
	return ""
}
