package sdd

type ArtifactKind string

const (
	ArtifactKindResearchNote        ArtifactKind = "research_note"
	ArtifactKindRiskLog             ArtifactKind = "risk_log"
	ArtifactKindStackDecision       ArtifactKind = "stack_decision"
	ArtifactKindSpecification       ArtifactKind = "specification"
	ArtifactKindDesign              ArtifactKind = "design"
	ArtifactKindTasks               ArtifactKind = "tasks"
	ArtifactKindAcceptance          ArtifactKind = "acceptance"
	ArtifactKindADR                 ArtifactKind = "adr"
	ArtifactKindSandboxConfig       ArtifactKind = "sandbox_config"
	ArtifactKindSandboxRun          ArtifactKind = "sandbox_run"
	ArtifactKindTestReport          ArtifactKind = "test_report"
	ArtifactKindDiffSummary         ArtifactKind = "diff_summary"
	ArtifactKindMergeRequestSummary ArtifactKind = "merge_request_summary"
	ArtifactKindReleaseNotes        ArtifactKind = "release_notes"
	ArtifactKindRollbackNotes       ArtifactKind = "rollback_notes"
	ArtifactKindHandoffNotes        ArtifactKind = "handoff_notes"
	ArtifactKindCode                ArtifactKind = "code"
)

type Artifact struct {
	Path   string
	Stage  StageID
	Kind   ArtifactKind
	Stale  bool
	Reason string
}

func StageForArtifactKind(kind ArtifactKind) (StageID, bool) {
	switch kind {
	case ArtifactKindResearchNote, ArtifactKindRiskLog, ArtifactKindStackDecision:
		return StageResearch, true
	case ArtifactKindSpecification, ArtifactKindDesign, ArtifactKindTasks, ArtifactKindAcceptance:
		return StageSpecification, true
	case ArtifactKindADR:
		return StageSpecification, true
	case ArtifactKindSandboxConfig, ArtifactKindSandboxRun, ArtifactKindTestReport, ArtifactKindDiffSummary, ArtifactKindCode:
		return StageBuildTest, true
	case ArtifactKindMergeRequestSummary, ArtifactKindReleaseNotes, ArtifactKindRollbackNotes, ArtifactKindHandoffNotes:
		return StageReleasePrep, true
	default:
		return "", false
	}
}
