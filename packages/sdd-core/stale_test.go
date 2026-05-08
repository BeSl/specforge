package sdd

import "testing"

func TestDownstreamStages(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name     string
		stage    StageID
		expected []StageID
	}{
		{
			name:     "research",
			stage:    StageResearch,
			expected: []StageID{StageSpecification, StageBuildTest, StageReleasePrep},
		},
		{
			name:     "specification",
			stage:    StageSpecification,
			expected: []StageID{StageBuildTest, StageReleasePrep},
		},
		{
			name:     "build_test",
			stage:    StageBuildTest,
			expected: []StageID{StageReleasePrep},
		},
		{
			name:     "unknown",
			stage:    StageID("unknown"),
			expected: nil,
		},
	}

	for _, tt := range tests {
		tt := tt
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			actual := DownstreamStages(tt.stage)
			if len(actual) != len(tt.expected) {
				t.Fatalf("unexpected downstream stage count: got %d want %d", len(actual), len(tt.expected))
			}
			for i := range actual {
				if actual[i] != tt.expected[i] {
					t.Fatalf("unexpected downstream stage at %d: got %q want %q", i, actual[i], tt.expected[i])
				}
			}
		})
	}
}

func TestStageForArtifactKind(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name  string
		kind  ArtifactKind
		stage StageID
		ok    bool
	}{
		{name: "research note", kind: ArtifactKindResearchNote, stage: StageResearch, ok: true},
		{name: "specification", kind: ArtifactKindSpecification, stage: StageSpecification, ok: true},
		{name: "code", kind: ArtifactKindCode, stage: StageBuildTest, ok: true},
		{name: "merge request summary", kind: ArtifactKindMergeRequestSummary, stage: StageReleasePrep, ok: true},
		{name: "unknown", kind: ArtifactKind("unknown"), ok: false},
	}

	for _, tt := range tests {
		tt := tt
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			stage, ok := StageForArtifactKind(tt.kind)
			if ok != tt.ok {
				t.Fatalf("unexpected ok value: got %t want %t", ok, tt.ok)
			}
			if stage != tt.stage {
				t.Fatalf("unexpected stage: got %q want %q", stage, tt.stage)
			}
		})
	}
}

func TestPropagateStale(t *testing.T) {
	t.Parallel()

	artifacts := []Artifact{
		{Path: "research.md", Stage: StageResearch, Kind: ArtifactKindResearchNote},
		{Path: "spec/SPEC.md", Stage: StageSpecification, Kind: ArtifactKindSpecification},
		{Path: "spec/TASKS.md", Stage: StageSpecification, Kind: ArtifactKindTasks},
		{Path: "sandbox.yaml", Stage: StageBuildTest, Kind: ArtifactKindSandboxConfig},
		{Path: "src/main.go", Stage: StageBuildTest, Kind: ArtifactKindCode},
		{Path: "test-report.md", Stage: StageBuildTest, Kind: ArtifactKindTestReport},
		{Path: "release-notes.md", Stage: StageReleasePrep, Kind: ArtifactKindMergeRequestSummary},
	}

	tests := []struct {
		name          string
		kind          ChangeKind
		wantStaleIdxs map[int]bool
		wantReason    string
	}{
		{
			name:          "research change",
			kind:          ChangeResearch,
			wantStaleIdxs: map[int]bool{1: true, 2: true, 3: true, 4: true, 5: true, 6: true},
			wantReason:    "research changed",
		},
		{
			name:          "code change",
			kind:          ChangeCode,
			wantStaleIdxs: map[int]bool{3: true, 4: true, 5: true, 6: true},
			wantReason:    "code changed",
		},
	}

	for _, tt := range tests {
		tt := tt
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			propagated := PropagateStale(artifacts, tt.kind)
			if len(propagated) != len(artifacts) {
				t.Fatalf("unexpected artifact count: got %d want %d", len(propagated), len(artifacts))
			}

			for i, artifact := range propagated {
				_, shouldBeStale := tt.wantStaleIdxs[i]
				if artifact.Stale != shouldBeStale {
					t.Fatalf("artifact %d stale mismatch: got %t want %t", i, artifact.Stale, shouldBeStale)
				}
				if shouldBeStale && artifact.Reason != tt.wantReason {
					t.Fatalf("artifact %d reason mismatch: got %q want %q", i, artifact.Reason, tt.wantReason)
				}
			}

			if artifacts[1].Stale || artifacts[4].Stale {
				t.Fatal("input artifacts were mutated")
			}
		})
	}
}
