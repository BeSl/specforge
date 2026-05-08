package controlplane

import (
	"encoding/json"
	"errors"
	"net/http"
	"strings"

	sdd "github.com/specforge/specforge/packages/sdd-core"
)

type Server struct {
	store *Store
	mux   *http.ServeMux
}

func NewServer(store *Store) *Server {
	s := &Server{
		store: store,
		mux:   http.NewServeMux(),
	}
	s.routes()
	return s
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
