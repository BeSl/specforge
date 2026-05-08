package sdd

type StageID string

const (
	StageResearch      StageID = "research"
	StageSpecification StageID = "specification"
	StageBuildTest     StageID = "build_test"
	StageReleasePrep   StageID = "release_prep"
)

var orderedStages = []StageID{
	StageResearch,
	StageSpecification,
	StageBuildTest,
	StageReleasePrep,
}

func AllStages() []StageID {
	stages := make([]StageID, len(orderedStages))
	copy(stages, orderedStages)
	return stages
}

func IsKnownStage(stage StageID) bool {
	for _, candidate := range orderedStages {
		if candidate == stage {
			return true
		}
	}
	return false
}

func DownstreamStages(stage StageID) []StageID {
	switch stage {
	case StageResearch:
		return []StageID{StageSpecification, StageBuildTest, StageReleasePrep}
	case StageSpecification:
		return []StageID{StageBuildTest, StageReleasePrep}
	case StageBuildTest:
		return []StageID{StageReleasePrep}
	default:
		return nil
	}
}
