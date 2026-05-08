package sdd

import "fmt"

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

func StageIndex(stage StageID) (int, bool) {
	for i, candidate := range orderedStages {
		if candidate == stage {
			return i, true
		}
	}
	return -1, false
}

func NextStage(stage StageID) (StageID, bool) {
	index, ok := StageIndex(stage)
	if !ok || index+1 >= len(orderedStages) {
		return "", false
	}
	return orderedStages[index+1], true
}

func ValidateStageTransition(from, to StageID) error {
	fromIndex, ok := StageIndex(from)
	if !ok {
		return fmt.Errorf("unknown from stage %q", from)
	}

	toIndex, ok := StageIndex(to)
	if !ok {
		return fmt.Errorf("unknown to stage %q", to)
	}

	if toIndex < fromIndex {
		return fmt.Errorf("cannot move stage backward from %q to %q", from, to)
	}

	if toIndex-fromIndex > 1 {
		return fmt.Errorf("cannot skip stage transition from %q to %q", from, to)
	}

	return nil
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
