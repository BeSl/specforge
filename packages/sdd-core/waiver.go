package sdd

import (
	"fmt"
	"time"
)

type StaleWaiver struct {
	ArtifactPath string
	ArtifactKind ArtifactKind
	Stage        StageID
	Actor        string
	Reason       string
	CreatedAt    time.Time
}

func (w StaleWaiver) Validate() error {
	if w.ArtifactPath == "" {
		return fmt.Errorf("artifact path is required")
	}
	if w.Actor == "" {
		return fmt.Errorf("actor is required")
	}
	if w.Reason == "" {
		return fmt.Errorf("reason is required")
	}
	if !IsKnownStage(w.Stage) {
		return fmt.Errorf("unknown stage %q", w.Stage)
	}
	if w.ArtifactKind != "" {
		if stage, ok := StageForArtifactKind(w.ArtifactKind); ok && stage != w.Stage {
			return fmt.Errorf("artifact kind %q does not belong to stage %q", w.ArtifactKind, w.Stage)
		}
	}
	return nil
}
