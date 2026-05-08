package sandbox

import (
	"errors"
	"fmt"
	"sync"
	"time"

	sandboxproviders "github.com/specforge/specforge/packages/sandbox-providers"
)

type DockerSandboxProvider struct {
	mu           sync.RWMutex
	environments map[string]*Environment
	logs         map[string][]LogEntry
	jobs         map[string][]sandboxproviders.Job
	evidence     map[string][]sandboxproviders.EvidenceFile
	jobSeq       int
}

func NewDockerSandboxProvider() *DockerSandboxProvider {
	return &DockerSandboxProvider{
		environments: make(map[string]*Environment),
		logs:         make(map[string][]LogEntry),
		jobs:         make(map[string][]sandboxproviders.Job),
		evidence:     make(map[string][]sandboxproviders.EvidenceFile),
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
	p.evidence[env.ID] = make([]sandboxproviders.EvidenceFile, 0)
	p.appendJobLocked(env, sandboxproviders.JobKindCreate, "", sandboxproviders.JobStatusSucceeded, "environment created", nil, now, now, now)
	p.appendLogLocked(env.ID, LogEntry{Timestamp: now, Stream: "system", Message: "environment created"})
	return cloneEnvironment(env), nil
}

func (p *DockerSandboxProvider) Start(environmentID string) error {
	return p.transition(environmentID, StatusRunning, sandboxproviders.JobKindStart, "environment started", nil)
}

func (p *DockerSandboxProvider) Stop(environmentID string) error {
	return p.transition(environmentID, StatusStopped, sandboxproviders.JobKindStop, "environment stopped", nil)
}

func (p *DockerSandboxProvider) Rebuild(environmentID string) error {
	return p.transition(environmentID, StatusStarting, sandboxproviders.JobKindRebuild, "environment rebuild requested", nil)
}

func (p *DockerSandboxProvider) Destroy(environmentID string) error {
	p.mu.Lock()
	defer p.mu.Unlock()

	env, ok := p.environments[environmentID]
	if !ok {
		return fmt.Errorf("environment %q not found", environmentID)
	}

	now := time.Now().UTC()
	p.appendJobLocked(env, sandboxproviders.JobKindDestroy, "", sandboxproviders.JobStatusSucceeded, "environment destroyed", nil, now, now, now)
	p.appendLogLocked(environmentID, LogEntry{Timestamp: now, Stream: "system", Message: "environment destroyed"})
	delete(p.environments, environmentID)
	return nil
}

func (p *DockerSandboxProvider) RunCommand(environmentID string, command string) error {
	p.mu.Lock()
	defer p.mu.Unlock()

	env, ok := p.environments[environmentID]
	if !ok {
		return fmt.Errorf("environment %q not found", environmentID)
	}

	now := time.Now().UTC()
	status := sandboxproviders.JobStatusSucceeded
	kind := sandboxproviders.JobKindCommand
	if sandboxproviders.IsTestCommand(command) {
		kind = sandboxproviders.JobKindTest
	}
	job := p.appendJobLocked(env, kind, command, status, "command executed", nil, now, now, now)
	evidence := sandboxproviders.BuildEvidence(job, "command executed")
	p.evidence[environmentID] = append(p.evidence[environmentID], evidence)
	p.appendJobEvidence(environmentID, job.ID, []sandboxproviders.EvidenceFile{evidence})
	p.appendLogLocked(environmentID, LogEntry{Timestamp: now, Stream: "command", Message: fmt.Sprintf("run: %s", command)})
	env.UpdatedAt = now
	return nil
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

func (p *DockerSandboxProvider) ListJobs(environmentID string) ([]sandboxproviders.Job, error) {
	p.mu.RLock()
	defer p.mu.RUnlock()

	jobs, ok := p.jobs[environmentID]
	if !ok {
		return []sandboxproviders.Job{}, nil
	}

	out := make([]sandboxproviders.Job, len(jobs))
	copy(out, jobs)
	return out, nil
}

func (p *DockerSandboxProvider) ListEvidence(environmentID string) ([]sandboxproviders.EvidenceFile, error) {
	p.mu.RLock()
	defer p.mu.RUnlock()

	evidence, ok := p.evidence[environmentID]
	if !ok {
		return []sandboxproviders.EvidenceFile{}, nil
	}

	out := make([]sandboxproviders.EvidenceFile, len(evidence))
	copy(out, evidence)
	return out, nil
}

func (p *DockerSandboxProvider) transition(environmentID string, status EnvironmentStatus, kind sandboxproviders.JobKind, message string, evidence []sandboxproviders.EvidenceFile) error {
	p.mu.Lock()
	defer p.mu.Unlock()

	env, ok := p.environments[environmentID]
	if !ok {
		return fmt.Errorf("environment %q not found", environmentID)
	}

	now := time.Now().UTC()
	env.Status = status
	env.UpdatedAt = now
	job := p.appendJobLocked(env, kind, "", sandboxproviders.JobStatusSucceeded, message, evidence, now, now, now)
	if len(evidence) > 0 {
		p.appendJobEvidence(environmentID, job.ID, evidence)
	}
	p.appendLogLocked(environmentID, LogEntry{Timestamp: now, Stream: "system", Message: message})
	return nil
}

func (p *DockerSandboxProvider) appendJobLocked(env *Environment, kind sandboxproviders.JobKind, command string, status sandboxproviders.JobStatus, message string, evidence []sandboxproviders.EvidenceFile, createdAt, startedAt, finishedAt time.Time) sandboxproviders.Job {
	p.jobSeq++
	job := sandboxproviders.Job{
		ID:            fmt.Sprintf("job-%d", p.jobSeq),
		Kind:          kind,
		Status:        status,
		ProjectID:     env.ProjectID,
		FeatureID:     env.FeatureID,
		EnvironmentID: env.ID,
		Branch:        env.Branch,
		Command:       command,
		Message:       message,
		Evidence:      append([]sandboxproviders.EvidenceFile(nil), evidence...),
		CreatedAt:     createdAt,
		StartedAt:     startedAt,
		FinishedAt:    finishedAt,
	}
	p.jobs[env.ID] = append(p.jobs[env.ID], job)
	return job
}

func (p *DockerSandboxProvider) appendJobEvidence(environmentID, jobID string, evidence []sandboxproviders.EvidenceFile) {
	if len(evidence) == 0 {
		return
	}
	jobs := p.jobs[environmentID]
	for i := range jobs {
		if jobs[i].ID == jobID {
			jobs[i].Evidence = append(jobs[i].Evidence, evidence...)
			p.jobs[environmentID] = jobs
			return
		}
	}
}

func (p *DockerSandboxProvider) appendLogLocked(environmentID string, entry LogEntry) {
	p.logs[environmentID] = append(p.logs[environmentID], entry)
}

func cloneEnvironment(env *Environment) *Environment {
	if env == nil {
		return nil
	}
	copyEnv := *env
	copyEnv.PreviewURLs = append([]PreviewURL(nil), env.PreviewURLs...)
	return &copyEnv
}
