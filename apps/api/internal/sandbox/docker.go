package sandbox

import (
	"errors"
	"fmt"
	"sync"
	"time"
)

type DockerSandboxProvider struct {
	mu           sync.RWMutex
	environments map[string]*Environment
	logs         map[string][]LogEntry
}

func NewDockerSandboxProvider() *DockerSandboxProvider {
	return &DockerSandboxProvider{
		environments: make(map[string]*Environment),
		logs:         make(map[string][]LogEntry),
	}
}

func (p *DockerSandboxProvider) Create(projectID, featureID, branch string) (*Environment, error) {
	if projectID == "" || featureID == "" || branch == "" {
		return nil, errors.New("projectID, featureID and branch are required")
	}

	p.mu.Lock()
	defer p.mu.Unlock()

	now := time.Now().UTC()
	env := &Environment{
		ID:        fmt.Sprintf("env-%d", len(p.environments)+1),
		ProjectID: projectID,
		FeatureID: featureID,
		Branch:    branch,
		Status:    StatusStopped,
		Provider:  "docker",
		PreviewURLs: []PreviewURL{
			{Name: "web", URL: "http://web.local"},
			{Name: "api", URL: "http://api.local"},
		},
		ResourceUsage: ResourceUsage{CPUPercent: 0, MemoryMB: 0, DiskMB: 0},
		CreatedAt:     now,
		UpdatedAt:     now,
	}
	p.environments[env.ID] = env
	p.logs[env.ID] = append(p.logs[env.ID], LogEntry{Timestamp: now, Stream: "system", Message: "environment created"})
	return cloneEnvironment(env), nil
}

func (p *DockerSandboxProvider) Start(environmentID string) error {
	return p.transition(environmentID, StatusRunning, "environment started")
}

func (p *DockerSandboxProvider) Stop(environmentID string) error {
	return p.transition(environmentID, StatusStopped, "environment stopped")
}

func (p *DockerSandboxProvider) Rebuild(environmentID string) error {
	return p.transition(environmentID, StatusStarting, "environment rebuild requested")
}

func (p *DockerSandboxProvider) Destroy(environmentID string) error {
	p.mu.Lock()
	defer p.mu.Unlock()

	if _, ok := p.environments[environmentID]; !ok {
		return fmt.Errorf("environment %q not found", environmentID)
	}
	delete(p.environments, environmentID)
	delete(p.logs, environmentID)
	return nil
}

func (p *DockerSandboxProvider) RunCommand(environmentID string, command string) error {
	return p.appendLog(environmentID, "command", fmt.Sprintf("run: %s", command))
}

func (p *DockerSandboxProvider) StreamLogs(environmentID string) ([]LogEntry, error) {
	p.mu.RLock()
	defer p.mu.RUnlock()

	logs, ok := p.logs[environmentID]
	if !ok {
		return nil, fmt.Errorf("environment %q not found", environmentID)
	}

	out := make([]LogEntry, len(logs))
	copy(out, logs)
	return out, nil
}

func (p *DockerSandboxProvider) GetPreviewEndpoints(environmentID string) ([]PreviewURL, error) {
	p.mu.RLock()
	defer p.mu.RUnlock()

	env, ok := p.environments[environmentID]
	if !ok {
		return nil, fmt.Errorf("environment %q not found", environmentID)
	}

	out := make([]PreviewURL, len(env.PreviewURLs))
	copy(out, env.PreviewURLs)
	return out, nil
}

func (p *DockerSandboxProvider) GetResourceUsage(environmentID string) (ResourceUsage, error) {
	p.mu.RLock()
	defer p.mu.RUnlock()

	env, ok := p.environments[environmentID]
	if !ok {
		return ResourceUsage{}, fmt.Errorf("environment %q not found", environmentID)
	}

	return env.ResourceUsage, nil
}

func (p *DockerSandboxProvider) transition(environmentID string, status EnvironmentStatus, message string) error {
	p.mu.Lock()
	defer p.mu.Unlock()

	env, ok := p.environments[environmentID]
	if !ok {
		return fmt.Errorf("environment %q not found", environmentID)
	}

	now := time.Now().UTC()
	env.Status = status
	env.UpdatedAt = now
	p.logs[environmentID] = append(p.logs[environmentID], LogEntry{Timestamp: now, Stream: "system", Message: message})
	return nil
}

func (p *DockerSandboxProvider) appendLog(environmentID, stream, message string) error {
	p.mu.Lock()
	defer p.mu.Unlock()

	env, ok := p.environments[environmentID]
	if !ok {
		return fmt.Errorf("environment %q not found", environmentID)
	}

	now := time.Now().UTC()
	p.logs[environmentID] = append(p.logs[environmentID], LogEntry{Timestamp: now, Stream: stream, Message: message})
	env.UpdatedAt = now
	return nil
}

func cloneEnvironment(env *Environment) *Environment {
	if env == nil {
		return nil
	}
	copyEnv := *env
	copyEnv.PreviewURLs = append([]PreviewURL(nil), env.PreviewURLs...)
	return &copyEnv
}
