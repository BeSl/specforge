package sdd

type ChangeKind string

const (
	ChangeResearch      ChangeKind = "research"
	ChangeSpecification ChangeKind = "specification"
	ChangeSandboxConfig ChangeKind = "sandbox_config"
	ChangeCode          ChangeKind = "code"
)

func IsKnownChangeKind(kind ChangeKind) bool {
	switch kind {
	case ChangeResearch, ChangeSpecification, ChangeSandboxConfig, ChangeCode:
		return true
	default:
		return false
	}
}

func AffectedStages(kind ChangeKind) []StageID {
	switch kind {
	case ChangeResearch:
		return []StageID{StageSpecification, StageBuildTest, StageReleasePrep}
	case ChangeSpecification:
		return []StageID{StageBuildTest, StageReleasePrep}
	case ChangeSandboxConfig, ChangeCode:
		return []StageID{StageBuildTest, StageReleasePrep}
	default:
		return nil
	}
}

func StaleReason(kind ChangeKind) string {
	switch kind {
	case ChangeResearch:
		return "research changed"
	case ChangeSpecification:
		return "specification changed"
	case ChangeSandboxConfig:
		return "sandbox configuration changed"
	case ChangeCode:
		return "code changed"
	default:
		return "changed"
	}
}

func PropagateStale(artifacts []Artifact, kind ChangeKind) []Artifact {
	affected := AffectedStages(kind)
	if len(affected) == 0 {
		out := make([]Artifact, len(artifacts))
		copy(out, artifacts)
		return out
	}

	stageSet := make(map[StageID]struct{}, len(affected))
	for _, stage := range affected {
		stageSet[stage] = struct{}{}
	}

	reason := StaleReason(kind)
	out := make([]Artifact, len(artifacts))
	for i, artifact := range artifacts {
		if _, ok := stageSet[artifact.Stage]; ok {
			artifact.Stale = true
			artifact.Reason = reason
		}
		out[i] = artifact
	}
	return out
}
