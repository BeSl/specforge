package sandboxproviders

import (
	"context"
	"strings"
	"time"
)

type JobKind string

const (
	JobKindCreate  JobKind = "create"
	JobKindStart   JobKind = "start"
	JobKindStop    JobKind = "stop"
	JobKindRebuild JobKind = "rebuild"
	JobKindDestroy JobKind = "destroy"
	JobKindCommand JobKind = "command"
	JobKindTest    JobKind = "test"
)

type JobStatus string

const (
	JobStatusQueued    JobStatus = "queued"
	JobStatusRunning   JobStatus = "running"
	JobStatusSucceeded JobStatus = "succeeded"
	JobStatusFailed    JobStatus = "failed"
)

type EvidenceFile struct {
	Path      string    `json:"path"`
	Content   string    `json:"content"`
	CreatedAt time.Time `json:"createdAt"`
}

type CommandPreset struct {
	ID          string `json:"id"`
	Name        string `json:"name"`
	Command     string `json:"command"`
	Platform    string `json:"platform"`
	Description string `json:"description"`
}

type Job struct {
	ID            string         `json:"id"`
	Kind          JobKind        `json:"kind"`
	Status        JobStatus      `json:"status"`
	ProjectID     string         `json:"projectId"`
	FeatureID     string         `json:"featureId"`
	EnvironmentID string         `json:"environmentId"`
	Branch        string         `json:"branch"`
	Command       string         `json:"command,omitempty"`
	PresetID      string         `json:"presetId,omitempty"`
	Message       string         `json:"message,omitempty"`
	Error         string         `json:"error,omitempty"`
	Evidence      []EvidenceFile `json:"evidence"`
	CreatedAt     time.Time      `json:"createdAt"`
	StartedAt     time.Time      `json:"startedAt"`
	FinishedAt    time.Time      `json:"finishedAt"`
}

type Executor interface {
	Execute(ctx context.Context, job Job) (Job, error)
}

func DefaultCommandPresets() []CommandPreset {
	return []CommandPreset{
		{
			ID:          "web-tests",
			Name:        "Web tests",
			Command:     "npm test",
			Platform:    "web",
			Description: "Run the default web test suite.",
		},
		{
			ID:          "web-lint",
			Name:        "Web lint",
			Command:     "npm run lint",
			Platform:    "web",
			Description: "Run the web linter.",
		},
		{
			ID:          "android-build",
			Name:        "Android build",
			Command:     "./gradlew build",
			Platform:    "android",
			Description: "Compile the Android project.",
		},
		{
			ID:          "android-test",
			Name:        "Android tests",
			Command:     "./gradlew test",
			Platform:    "android",
			Description: "Run Android unit tests.",
		},
		{
			ID:          "android-lint",
			Name:        "Android lint",
			Command:     "./gradlew lint",
			Platform:    "android",
			Description: "Run Android lint checks.",
		},
		{
			ID:          "android-assemble-debug",
			Name:        "Android assembleDebug",
			Command:     "./gradlew assembleDebug",
			Platform:    "android",
			Description: "Build the Android debug artifact.",
		},
	}
}

func TestPresetIDs() []string {
	return []string{"web-tests", "android-test", "android-lint"}
}

func IsTestCommand(command string) bool {
	command = strings.ToLower(command)
	return strings.Contains(command, "test") || strings.Contains(command, "lint")
}

func EvidencePathForJob(job Job) string {
	if job.Kind == JobKindTest || IsTestCommand(job.Command) {
		return "test-report.md"
	}
	return "sandbox-run.md"
}

func BuildEvidence(job Job, message string) EvidenceFile {
	path := EvidencePathForJob(job)
	if message == "" {
		message = "command completed"
	}
	return EvidenceFile{
		Path:      path,
		Content:   evidenceMarkdown(job, message),
		CreatedAt: time.Now().UTC(),
	}
}

func evidenceMarkdown(job Job, message string) string {
	var b strings.Builder
	b.WriteString("# ")
	b.WriteString(string(job.Kind))
	b.WriteString(" evidence\n\n")
	b.WriteString("- job: ")
	b.WriteString(job.ID)
	b.WriteString("\n- status: ")
	b.WriteString(string(job.Status))
	b.WriteString("\n- command: ")
	b.WriteString(job.Command)
	b.WriteString("\n- message: ")
	b.WriteString(message)
	b.WriteString("\n")
	return b.String()
}
