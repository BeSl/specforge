package controlplane

import (
	"fmt"
	"sort"
	"strings"
	"sync"
	"time"

	sdd "github.com/specforge/specforge/packages/sdd-core"
)

type Store struct {
	mu         sync.RWMutex
	projectSeq int
	featureSeq int
	projects   map[string]*projectRecord
}

type projectRecord struct {
	project  Project
	features map[string]*featureRecord
}

type featureRecord struct {
	feature Feature
}

func NewStore() *Store {
	return &Store{
		projects: make(map[string]*projectRecord),
	}
}

func (s *Store) ListProjects() []Project {
	s.mu.RLock()
	defer s.mu.RUnlock()

	projects := make([]Project, 0, len(s.projects))
	for _, record := range s.projects {
		projects = append(projects, snapshotProject(record))
	}
	sort.Slice(projects, func(i, j int) bool {
		return projects[i].CreatedAt.Before(projects[j].CreatedAt)
	})
	return projects
}

func (s *Store) CreateProject(req CreateProjectRequest) (Project, error) {
	if strings.TrimSpace(req.Name) == "" {
		return Project{}, fmt.Errorf("name is required")
	}

	s.mu.Lock()
	defer s.mu.Unlock()

	s.projectSeq++
	now := time.Now().UTC()
	project := Project{
		ID:            fmt.Sprintf("proj-%d", s.projectSeq),
		Name:          strings.TrimSpace(req.Name),
		RepositoryURL: strings.TrimSpace(req.RepositoryURL),
		DefaultBranch: defaultString(strings.TrimSpace(req.DefaultBranch), "main"),
		ProjectType:   defaultString(strings.TrimSpace(req.ProjectType), "web"),
		FeatureCount:  0,
		CreatedAt:     now,
		UpdatedAt:     now,
	}

	s.projects[project.ID] = &projectRecord{
		project:  project,
		features: make(map[string]*featureRecord),
	}

	return project, nil
}

func (s *Store) GetProject(projectID string) (Project, bool) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	record, ok := s.projects[projectID]
	if !ok {
		return Project{}, false
	}
	return snapshotProject(record), true
}

func (s *Store) ListFeatures(projectID string) ([]Feature, bool) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	record, ok := s.projects[projectID]
	if !ok {
		return nil, false
	}

	features := make([]Feature, 0, len(record.features))
	for _, featureRecord := range record.features {
		features = append(features, snapshotFeature(featureRecord))
	}
	sort.Slice(features, func(i, j int) bool {
		return features[i].CreatedAt.Before(features[j].CreatedAt)
	})
	return features, true
}

func (s *Store) CreateFeature(projectID string, req CreateFeatureRequest) (Feature, error) {
	title := strings.TrimSpace(req.Title)
	shortName := strings.TrimSpace(req.ShortName)
	if title == "" {
		return Feature{}, fmt.Errorf("title is required")
	}
	if shortName == "" {
		shortName = slugify(title)
	}

	s.mu.Lock()
	defer s.mu.Unlock()

	record, ok := s.projects[projectID]
	if !ok {
		return Feature{}, fmt.Errorf("project %q not found", projectID)
	}

	s.featureSeq++
	now := time.Now().UTC()
	featureID := fmt.Sprintf("feat-%d", s.featureSeq)
	feature := Feature{
		ID:               featureID,
		ProjectID:        projectID,
		Title:            title,
		ShortName:        shortName,
		Branch:           fmt.Sprintf("specforge/%s-%s", featureID, shortName),
		Status:           "active",
		CurrentStage:     sdd.StageResearch,
		ProblemStatement: strings.TrimSpace(req.ProblemStatement),
		Artifacts:        seedResearchArtifacts(now),
		CreatedAt:        now,
		UpdatedAt:        now,
	}
	feature.Stages = buildStages(feature)

	record.features[feature.ID] = &featureRecord{feature: feature}
	record.project.FeatureCount = len(record.features)
	record.project.UpdatedAt = now

	return snapshotFeature(record.features[feature.ID]), nil
}

func (s *Store) DeleteProject(projectID string) {
	s.mu.Lock()
	defer s.mu.Unlock()
	delete(s.projects, projectID)
}

func (s *Store) DeleteFeature(projectID, featureID string) {
	s.mu.Lock()
	defer s.mu.Unlock()

	record, ok := s.projects[projectID]
	if !ok {
		return
	}
	delete(record.features, featureID)
	record.project.FeatureCount = len(record.features)
	record.project.UpdatedAt = time.Now().UTC()
}

func (s *Store) GetFeature(projectID, featureID string) (Feature, bool) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	record, ok := s.projects[projectID]
	if !ok {
		return Feature{}, false
	}
	featureRecord, ok := record.features[featureID]
	if !ok {
		return Feature{}, false
	}
	return snapshotFeature(featureRecord), true
}

func (s *Store) ListStages(projectID, featureID string) ([]StageState, bool) {
	feature, ok := s.GetFeature(projectID, featureID)
	if !ok {
		return nil, false
	}
	return feature.Stages, true
}

func (s *Store) ListArtifacts(projectID, featureID string) ([]Artifact, bool) {
	feature, ok := s.GetFeature(projectID, featureID)
	if !ok {
		return nil, false
	}
	return feature.Artifacts, true
}

func (s *Store) WaiveStale(projectID, featureID, artifactID string, req WaiveStaleRequest) (Artifact, error) {
	if strings.TrimSpace(req.Actor) == "" {
		return Artifact{}, fmt.Errorf("actor is required")
	}
	if strings.TrimSpace(req.Reason) == "" {
		return Artifact{}, fmt.Errorf("reason is required")
	}

	s.mu.Lock()
	defer s.mu.Unlock()

	record, ok := s.projects[projectID]
	if !ok {
		return Artifact{}, fmt.Errorf("project %q not found", projectID)
	}
	featureRecord, ok := record.features[featureID]
	if !ok {
		return Artifact{}, fmt.Errorf("feature %q not found", featureID)
	}

	feature := featureRecord.feature
	for i, artifact := range feature.Artifacts {
		if artifact.ID != artifactID {
			continue
		}
		if !artifact.Stale {
			return Artifact{}, fmt.Errorf("artifact %q is not stale", artifactID)
		}

		waiver := sdd.StaleWaiver{
			ArtifactPath: artifact.Path,
			ArtifactKind: artifact.Kind,
			Stage:        artifact.Stage,
			Actor:        strings.TrimSpace(req.Actor),
			Reason:       strings.TrimSpace(req.Reason),
			CreatedAt:    time.Now().UTC(),
		}
		if err := waiver.Validate(); err != nil {
			return Artifact{}, err
		}

		artifact.Stale = false
		artifact.StaleReason = ""
		artifact.StaleWaived = true
		artifact.StaleWaiverActor = waiver.Actor
		artifact.StaleWaiverReason = waiver.Reason
		artifact.UpdatedAt = waiver.CreatedAt
		feature.Artifacts[i] = artifact
		feature.UpdatedAt = waiver.CreatedAt
		feature.Stages = buildStages(feature)
		featureRecord.feature = feature
		return artifact, nil
	}

	return Artifact{}, fmt.Errorf("artifact %q not found", artifactID)
}

func snapshotProject(record *projectRecord) Project {
	project := record.project
	project.FeatureCount = len(record.features)
	return project
}

func snapshotFeature(record *featureRecord) Feature {
	feature := record.feature
	feature.Stages = buildStages(feature)
	return feature
}

func buildStages(feature Feature) []StageState {
	stageOrder := sdd.AllStages()
	artifactByStage := map[sdd.StageID][]Artifact{}
	for _, artifact := range feature.Artifacts {
		artifactByStage[artifact.Stage] = append(artifactByStage[artifact.Stage], artifact)
	}

	stages := make([]StageState, 0, len(stageOrder))
	currentIndex, _ := sdd.StageIndex(feature.CurrentStage)

	for idx, stageID := range stageOrder {
		required := requiredArtifacts(stageID)
		artifacts := artifactByStage[stageID]
		staleCount := 0
		var lastUpdated time.Time
		var staleReason string
		for _, artifact := range artifacts {
			if artifact.UpdatedAt.After(lastUpdated) {
				lastUpdated = artifact.UpdatedAt
			}
			if artifact.Stale {
				staleCount++
				if staleReason == "" {
					staleReason = artifact.StaleReason
				}
			}
		}

		status := "not started"
		switch {
		case idx < currentIndex:
			status = "done"
		case idx == currentIndex:
			status = "active"
		}
		if staleCount > 0 {
			status = "stale"
		}

		stages = append(stages, StageState{
			ID:                stageID,
			Name:              stageName(stageID),
			Status:            status,
			RequiredArtifacts: required,
			ArtifactCount:     len(artifacts),
			StaleCount:        staleCount,
			StaleReason:       staleReason,
			BlockingIssues:    blockingIssuesForStage(status, artifacts, required),
			LastUpdated:       lastUpdated,
		})
	}

	return stages
}

func requiredArtifacts(stage sdd.StageID) []string {
	switch stage {
	case sdd.StageResearch:
		return []string{"research.md", "risks.md", "stack-decision.md"}
	case sdd.StageSpecification:
		return []string{"SPEC.md", "DESIGN.md", "TASKS.md", "ACCEPTANCE.md"}
	case sdd.StageBuildTest:
		return []string{".specforge/sandbox.yaml", "sandbox-run.md", "test-report.md"}
	case sdd.StageReleasePrep:
		return []string{"pr-summary.md", "release-notes.md", "rollback-notes.md", "handoff-notes.md"}
	default:
		return nil
	}
}

func stageName(stage sdd.StageID) string {
	switch stage {
	case sdd.StageResearch:
		return "Research"
	case sdd.StageSpecification:
		return "Specification"
	case sdd.StageBuildTest:
		return "Build & Test"
	case sdd.StageReleasePrep:
		return "Release Prep"
	default:
		return string(stage)
	}
}

func blockingIssuesForStage(status string, artifacts []Artifact, required []string) []string {
	if status == "not started" {
		return []string{"stage has not started"}
	}

	present := make(map[string]struct{}, len(artifacts))
	for _, artifact := range artifacts {
		present[artifact.Path] = struct{}{}
	}

	missing := make([]string, 0)
	for _, requiredPath := range required {
		if _, ok := present[requiredPath]; !ok {
			missing = append(missing, requiredPath)
		}
	}
	if len(missing) == 0 {
		return nil
	}
	return []string{fmt.Sprintf("missing artifacts: %s", strings.Join(missing, ", "))}
}

func seedResearchArtifacts(now time.Time) []Artifact {
	paths := []string{"research.md", "risks.md", "stack-decision.md"}
	artifacts := make([]Artifact, 0, len(paths))
	for _, path := range paths {
		kind, stage, ok := sdd.ClassifyArtifactPath(path)
		if !ok {
			continue
		}
		artifacts = append(artifacts, Artifact{
			ID:        fmt.Sprintf("art-%d", len(artifacts)+1),
			Path:      path,
			Kind:      kind,
			Stage:     stage,
			UpdatedAt: now,
		})
	}
	return artifacts
}

func slugify(input string) string {
	input = strings.ToLower(strings.TrimSpace(input))
	var b strings.Builder
	lastDash := false
	for _, r := range input {
		switch {
		case r >= 'a' && r <= 'z', r >= '0' && r <= '9':
			b.WriteRune(r)
			lastDash = false
		default:
			if !lastDash {
				b.WriteByte('-')
				lastDash = true
			}
		}
	}
	return strings.Trim(b.String(), "-")
}

func defaultString(value, fallback string) string {
	if strings.TrimSpace(value) == "" {
		return fallback
	}
	return value
}
