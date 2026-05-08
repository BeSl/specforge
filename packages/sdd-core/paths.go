package sdd

import (
	"path/filepath"
	"strings"
)

func ClassifyArtifactPath(path string) (ArtifactKind, StageID, bool) {
	normalized := strings.ToLower(filepath.ToSlash(strings.TrimSpace(path)))
	base := filepath.Base(normalized)

	switch {
	case normalized == "research.md":
		return ArtifactKindResearchNote, StageResearch, true
	case normalized == "risks.md":
		return ArtifactKindRiskLog, StageResearch, true
	case normalized == "stack-decision.md":
		return ArtifactKindStackDecision, StageResearch, true
	case base == "spec.md":
		return ArtifactKindSpecification, StageSpecification, true
	case base == "design.md":
		return ArtifactKindDesign, StageSpecification, true
	case base == "tasks.md":
		return ArtifactKindTasks, StageSpecification, true
	case base == "acceptance.md":
		return ArtifactKindAcceptance, StageSpecification, true
	case base == "adr.md" || strings.HasPrefix(base, "adr-") && strings.HasSuffix(base, ".md"):
		return ArtifactKindADR, StageSpecification, true
	case base == "sandbox.yaml" || base == "sandbox.yml":
		return ArtifactKindSandboxConfig, StageBuildTest, true
	case base == "sandbox-run.md":
		return ArtifactKindSandboxRun, StageBuildTest, true
	case base == "test-report.md":
		return ArtifactKindTestReport, StageBuildTest, true
	case base == "diff-summary.md":
		return ArtifactKindDiffSummary, StageBuildTest, true
	case base == "code":
		return ArtifactKindCode, StageBuildTest, true
	case base == "pr-summary.md" || base == "mr-summary.md" || base == "merge-request-summary.md":
		return ArtifactKindMergeRequestSummary, StageReleasePrep, true
	case base == "release-notes.md":
		return ArtifactKindReleaseNotes, StageReleasePrep, true
	case base == "rollback-notes.md":
		return ArtifactKindRollbackNotes, StageReleasePrep, true
	case base == "handoff-notes.md":
		return ArtifactKindHandoffNotes, StageReleasePrep, true
	default:
		return "", "", false
	}
}

func ArtifactFromPath(path string) (Artifact, bool) {
	kind, stage, ok := ClassifyArtifactPath(path)
	if !ok {
		return Artifact{}, false
	}

	return Artifact{
		Path:  filepath.ToSlash(strings.TrimSpace(path)),
		Stage: stage,
		Kind:  kind,
	}, true
}
