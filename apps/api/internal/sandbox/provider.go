package sandbox

import (
	"time"

	sandboxproviders "github.com/specforge/specforge/packages/sandbox-providers"
)

type EnvironmentStatus string

const (
	StatusStopped  EnvironmentStatus = "stopped"
	StatusStarting EnvironmentStatus = "starting"
	StatusRunning  EnvironmentStatus = "running"
	StatusFailed   EnvironmentStatus = "failed"
)

type Environment struct {
	ID            string
	ProjectID     string
	FeatureID     string
	Branch        string
	Status        EnvironmentStatus
	Provider      string
	PreviewURLs   []PreviewURL
	ResourceUsage ResourceUsage
	CreatedAt     time.Time
	UpdatedAt     time.Time
}

type Provider interface {
	Create(projectID, featureID, branch string) (*Environment, error)
	Start(environmentID string) error
	Stop(environmentID string) error
	Rebuild(environmentID string) error
	Destroy(environmentID string) error
	RunCommand(environmentID string, command string) error
	StreamLogs(environmentID string) ([]LogEntry, error)
	GetPreviewEndpoints(environmentID string) ([]PreviewURL, error)
	GetResourceUsage(environmentID string) (ResourceUsage, error)
	ListJobs(environmentID string) ([]sandboxproviders.Job, error)
	ListEvidence(environmentID string) ([]sandboxproviders.EvidenceFile, error)
}

type PreviewURL struct {
	Name string `json:"name"`
	URL  string `json:"url"`
}

type ResourceUsage struct {
	CPUPercent float64 `json:"cpuPercent"`
	MemoryMB   int     `json:"memoryMb"`
	DiskMB     int     `json:"diskMb"`
}

type LogEntry struct {
	Timestamp time.Time `json:"timestamp"`
	Stream    string    `json:"stream"`
	Message   string    `json:"message"`
}
