package sdd

import (
	"testing"
	"time"
)

func TestValidateStageTransition(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name    string
		from    StageID
		to      StageID
		wantErr bool
	}{
		{name: "same stage", from: StageResearch, to: StageResearch},
		{name: "next stage", from: StageResearch, to: StageSpecification},
		{name: "skip stage", from: StageResearch, to: StageBuildTest, wantErr: true},
		{name: "backward", from: StageBuildTest, to: StageSpecification, wantErr: true},
		{name: "unknown from", from: StageID("unknown"), to: StageSpecification, wantErr: true},
		{name: "unknown to", from: StageResearch, to: StageID("unknown"), wantErr: true},
	}

	for _, tt := range tests {
		tt := tt
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			err := ValidateStageTransition(tt.from, tt.to)
			if tt.wantErr && err == nil {
				t.Fatal("expected error")
			}
			if !tt.wantErr && err != nil {
				t.Fatalf("unexpected error: %v", err)
			}
		})
	}
}

func TestClassifyArtifactPath(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name  string
		path  string
		kind  ArtifactKind
		stage StageID
		ok    bool
	}{
		{name: "research", path: "research.md", kind: ArtifactKindResearchNote, stage: StageResearch, ok: true},
		{name: "risk log", path: "risks.md", kind: ArtifactKindRiskLog, stage: StageResearch, ok: true},
		{name: "stack decision", path: "stack-decision.md", kind: ArtifactKindStackDecision, stage: StageResearch, ok: true},
		{name: "spec", path: "specs/000-platform-core/SPEC.md", kind: ArtifactKindSpecification, stage: StageSpecification, ok: true},
		{name: "design", path: "DESIGN.md", kind: ArtifactKindDesign, stage: StageSpecification, ok: true},
		{name: "tasks", path: "TASKS.md", kind: ArtifactKindTasks, stage: StageSpecification, ok: true},
		{name: "acceptance", path: "ACCEPTANCE.md", kind: ArtifactKindAcceptance, stage: StageSpecification, ok: true},
		{name: "adr", path: "docs/architecture/adr/ADR-005-stage-stale-propagation.md", kind: ArtifactKindADR, stage: StageSpecification, ok: true},
		{name: "sandbox config", path: ".specforge/sandbox.yaml", kind: ArtifactKindSandboxConfig, stage: StageBuildTest, ok: true},
		{name: "sandbox run", path: "sandbox-run.md", kind: ArtifactKindSandboxRun, stage: StageBuildTest, ok: true},
		{name: "test report", path: "test-report.md", kind: ArtifactKindTestReport, stage: StageBuildTest, ok: true},
		{name: "diff summary", path: "diff-summary.md", kind: ArtifactKindDiffSummary, stage: StageBuildTest, ok: true},
		{name: "release notes", path: "release-notes.md", kind: ArtifactKindReleaseNotes, stage: StageReleasePrep, ok: true},
		{name: "rollback notes", path: "rollback-notes.md", kind: ArtifactKindRollbackNotes, stage: StageReleasePrep, ok: true},
		{name: "handoff notes", path: "handoff-notes.md", kind: ArtifactKindHandoffNotes, stage: StageReleasePrep, ok: true},
		{name: "unknown", path: "notes.txt", ok: false},
	}

	for _, tt := range tests {
		tt := tt
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			kind, stage, ok := ClassifyArtifactPath(tt.path)
			if ok != tt.ok {
				t.Fatalf("unexpected ok value: got %t want %t", ok, tt.ok)
			}
			if kind != tt.kind {
				t.Fatalf("unexpected kind: got %q want %q", kind, tt.kind)
			}
			if stage != tt.stage {
				t.Fatalf("unexpected stage: got %q want %q", stage, tt.stage)
			}
		})
	}
}

func TestArtifactFromPath(t *testing.T) {
	t.Parallel()

	artifact, ok := ArtifactFromPath("  specs/000-platform-core/SPEC.md  ")
	if !ok {
		t.Fatal("expected artifact to be classified")
	}

	if artifact.Path != "specs/000-platform-core/SPEC.md" {
		t.Fatalf("unexpected path: got %q", artifact.Path)
	}
	if artifact.Stage != StageSpecification {
		t.Fatalf("unexpected stage: got %q", artifact.Stage)
	}
	if artifact.Kind != ArtifactKindSpecification {
		t.Fatalf("unexpected kind: got %q", artifact.Kind)
	}
}

func TestStaleWaiverValidate(t *testing.T) {
	t.Parallel()

	now := time.Date(2026, 5, 8, 12, 0, 0, 0, time.UTC)
	waiver := StaleWaiver{
		ArtifactPath: "SPEC.md",
		ArtifactKind: ArtifactKindSpecification,
		Stage:        StageSpecification,
		Actor:        "alice",
		Reason:       "Reviewed and accepted",
		CreatedAt:    now,
	}

	if err := waiver.Validate(); err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	invalid := StaleWaiver{
		ArtifactPath: "SPEC.md",
		ArtifactKind: ArtifactKindSpecification,
		Stage:        StageBuildTest,
		Actor:        "alice",
		Reason:       "Reviewed and accepted",
		CreatedAt:    now,
	}

	if err := invalid.Validate(); err == nil {
		t.Fatal("expected mismatch error")
	}
}
