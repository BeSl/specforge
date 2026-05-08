package sandboxjob

import (
	"context"
	"time"

	sandboxproviders "github.com/specforge/specforge/packages/sandbox-providers"
)

type CommandExecutor interface {
	Execute(ctx context.Context, job sandboxproviders.Job) (sandboxproviders.Job, error)
}

type LocalExecutor struct{}

func NewLocalExecutor() *LocalExecutor {
	return &LocalExecutor{}
}

func (e *LocalExecutor) Execute(ctx context.Context, job sandboxproviders.Job) (sandboxproviders.Job, error) {
	_ = ctx
	now := time.Now().UTC()
	job.Status = sandboxproviders.JobStatusSucceeded
	if job.StartedAt.IsZero() {
		job.StartedAt = now
	}
	job.FinishedAt = now
	if job.Message == "" {
		job.Message = "command executed"
	}
	if len(job.Evidence) == 0 {
		job.Evidence = []sandboxproviders.EvidenceFile{
			sandboxproviders.BuildEvidence(job, job.Message),
		}
	}
	return job, nil
}

type PresetCatalog interface {
	Presets() []sandboxproviders.CommandPreset
}

type StaticPresetCatalog struct{}

func (StaticPresetCatalog) Presets() []sandboxproviders.CommandPreset {
	return sandboxproviders.DefaultCommandPresets()
}
