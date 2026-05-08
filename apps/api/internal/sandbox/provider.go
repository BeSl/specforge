package sandbox

type EnvironmentStatus string

const (
	StatusStopped EnvironmentStatus = "stopped"
	StatusRunning EnvironmentStatus = "running"
	StatusFailed  EnvironmentStatus = "failed"
)

type Environment struct {
	ID       string
	Project  string
	Branch   string
	Status   EnvironmentStatus
	Provider string
}

type Provider interface {
	Create(projectID, branch string) (*Environment, error)
	Start(environmentID string) error
	Stop(environmentID string) error
	Rebuild(environmentID string) error
	Destroy(environmentID string) error
	RunCommand(environmentID string, command string) error
}
