package controlplane

import (
	"fmt"
	"sync"
	"time"

	"github.com/specforge/specforge/apps/api/internal/sandbox"
	sandboxproviders "github.com/specforge/specforge/packages/sandbox-providers"
)

type SandboxState struct {
	ID            string                          `json:"id"`
	ProjectID     string                          `json:"projectId"`
	FeatureID     string                          `json:"featureId"`
	Branch        string                          `json:"branch"`
	Status        sandbox.EnvironmentStatus       `json:"status"`
	Provider      string                          `json:"provider"`
	PreviewURLs   []sandbox.PreviewURL            `json:"previewUrls"`
	ResourceUsage sandbox.ResourceUsage           `json:"resourceUsage"`
	Jobs          []sandboxproviders.Job          `json:"jobs"`
	Evidence      []sandboxproviders.EvidenceFile `json:"evidence"`
	CreatedAt     time.Time                       `json:"createdAt"`
	UpdatedAt     time.Time                       `json:"updatedAt"`
}

type CreateSandboxRequest struct {
	Branch string `json:"branch,omitempty"`
}

type SandboxActionRequest struct {
	Command string `json:"command,omitempty"`
}

type SandboxTestRequest struct {
	PresetID string `json:"presetId,omitempty"`
	Command  string `json:"command,omitempty"`
}

type SandboxStore struct {
	mu       sync.RWMutex
	provider sandbox.Provider
	envs     map[string]*SandboxState
}

func NewSandboxStore(provider sandbox.Provider) *SandboxStore {
	return &SandboxStore{
		provider: provider,
		envs:     make(map[string]*SandboxState),
	}
}

func (s *SandboxStore) Create(projectID, featureID, branch string) (SandboxState, error) {
	env, err := s.provider.Create(projectID, featureID, branch)
	if err != nil {
		return SandboxState{}, err
	}
	state := sandboxStateFromEnvironment(env)
	s.mu.Lock()
	s.envs[s.key(projectID, featureID)] = &state
	s.mu.Unlock()
	if err := s.refresh(projectID, featureID); err != nil {
		return SandboxState{}, err
	}
	current, ok := s.Current(projectID, featureID)
	if !ok {
		return SandboxState{}, fmt.Errorf("sandbox state not found")
	}
	return current, nil
}

func (s *SandboxStore) Current(projectID, featureID string) (SandboxState, bool) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	env, ok := s.envs[s.key(projectID, featureID)]
	if !ok {
		return SandboxState{}, false
	}
	return *env, true
}

func (s *SandboxStore) Start(projectID, featureID string) error {
	env, err := s.require(projectID, featureID)
	if err != nil {
		return err
	}
	if err := s.provider.Start(env.ID); err != nil {
		return err
	}
	s.update(projectID, featureID, sandbox.StatusRunning)
	return s.refresh(projectID, featureID)
}

func (s *SandboxStore) Stop(projectID, featureID string) error {
	env, err := s.require(projectID, featureID)
	if err != nil {
		return err
	}
	if err := s.provider.Stop(env.ID); err != nil {
		return err
	}
	s.update(projectID, featureID, sandbox.StatusStopped)
	return s.refresh(projectID, featureID)
}

func (s *SandboxStore) Rebuild(projectID, featureID string) error {
	env, err := s.require(projectID, featureID)
	if err != nil {
		return err
	}
	if err := s.provider.Rebuild(env.ID); err != nil {
		return err
	}
	s.update(projectID, featureID, sandbox.StatusStarting)
	return s.refresh(projectID, featureID)
}

func (s *SandboxStore) Destroy(projectID, featureID string) error {
	env, err := s.require(projectID, featureID)
	if err != nil {
		return err
	}
	if err := s.provider.Destroy(env.ID); err != nil {
		return err
	}
	s.mu.Lock()
	delete(s.envs, s.key(projectID, featureID))
	s.mu.Unlock()
	return nil
}

func (s *SandboxStore) RunCommand(projectID, featureID, command string) error {
	env, err := s.require(projectID, featureID)
	if err != nil {
		return err
	}
	if err := s.provider.RunCommand(env.ID, command); err != nil {
		return err
	}
	return s.refresh(projectID, featureID)
}

func (s *SandboxStore) Logs(projectID, featureID string) ([]sandbox.LogEntry, error) {
	env, err := s.require(projectID, featureID)
	if err != nil {
		return nil, fmt.Errorf("no sandbox environment")
	}
	return s.provider.StreamLogs(env.ID)
}

func (s *SandboxStore) Jobs(projectID, featureID string) ([]sandboxproviders.Job, error) {
	env, err := s.require(projectID, featureID)
	if err != nil {
		return nil, fmt.Errorf("no sandbox environment")
	}
	return s.provider.ListJobs(env.ID)
}

func (s *SandboxStore) Evidence(projectID, featureID string) ([]sandboxproviders.EvidenceFile, error) {
	env, err := s.require(projectID, featureID)
	if err != nil {
		return nil, fmt.Errorf("no sandbox environment")
	}
	return s.provider.ListEvidence(env.ID)
}

func (s *SandboxStore) refresh(projectID, featureID string) error {
	env, err := s.require(projectID, featureID)
	if err != nil {
		return nil
	}
	logs, err := s.provider.StreamLogs(env.ID)
	if err != nil {
		return err
	}
	previewURLs, err := s.provider.GetPreviewEndpoints(env.ID)
	if err != nil {
		return err
	}
	usage, err := s.provider.GetResourceUsage(env.ID)
	if err != nil {
		return err
	}
	jobs, err := s.provider.ListJobs(env.ID)
	if err != nil {
		return err
	}
	evidence, err := s.provider.ListEvidence(env.ID)
	if err != nil {
		return err
	}

	s.mu.Lock()
	defer s.mu.Unlock()
	current, ok := s.envs[s.key(projectID, featureID)]
	if !ok {
		return nil
	}
	current.PreviewURLs = previewURLs
	current.ResourceUsage = usage
	current.Jobs = jobs
	current.Evidence = evidence
	if len(logs) > 0 {
		current.UpdatedAt = logs[len(logs)-1].Timestamp
	}
	return nil
}

func (s *SandboxStore) require(projectID, featureID string) (*SandboxState, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	env, ok := s.envs[s.key(projectID, featureID)]
	if !ok {
		return nil, fmt.Errorf("no sandbox environment")
	}
	return env, nil
}

func (s *SandboxStore) update(projectID, featureID string, status sandbox.EnvironmentStatus) {
	s.mu.Lock()
	defer s.mu.Unlock()

	if env, ok := s.envs[s.key(projectID, featureID)]; ok {
		env.Status = status
	}
}

func (s *SandboxStore) key(projectID, featureID string) string {
	return projectID + ":" + featureID
}

func sandboxStateFromEnvironment(env *sandbox.Environment) SandboxState {
	return SandboxState{
		ID:            env.ID,
		ProjectID:     env.ProjectID,
		FeatureID:     env.FeatureID,
		Branch:        env.Branch,
		Status:        env.Status,
		Provider:      env.Provider,
		PreviewURLs:   append([]sandbox.PreviewURL(nil), env.PreviewURLs...),
		ResourceUsage: env.ResourceUsage,
		Jobs:          nil,
		Evidence:      nil,
		CreatedAt:     env.CreatedAt,
		UpdatedAt:     env.UpdatedAt,
	}
}
