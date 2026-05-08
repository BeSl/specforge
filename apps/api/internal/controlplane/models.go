package controlplane

import (
	"time"

	sdd "github.com/specforge/specforge/packages/sdd-core"
)

type Project struct {
	ID            string    `json:"id"`
	Name          string    `json:"name"`
	RepositoryURL string    `json:"repositoryUrl"`
	DefaultBranch string    `json:"defaultBranch"`
	ProjectType   string    `json:"projectType"`
	FeatureCount  int       `json:"featureCount"`
	CreatedAt     time.Time `json:"createdAt"`
	UpdatedAt     time.Time `json:"updatedAt"`
}

type Feature struct {
	ID               string       `json:"id"`
	ProjectID        string       `json:"projectId"`
	Title            string       `json:"title"`
	ShortName        string       `json:"shortName"`
	Branch           string       `json:"branch"`
	Status           string       `json:"status"`
	CurrentStage     sdd.StageID  `json:"currentStage"`
	ProblemStatement string       `json:"problemStatement,omitempty"`
	Artifacts        []Artifact   `json:"artifacts"`
	Stages           []StageState `json:"stages"`
	CreatedAt        time.Time    `json:"createdAt"`
	UpdatedAt        time.Time    `json:"updatedAt"`
}

type Artifact struct {
	ID                string           `json:"id"`
	Path              string           `json:"path"`
	Kind              sdd.ArtifactKind `json:"kind"`
	Stage             sdd.StageID      `json:"stage"`
	Stale             bool             `json:"stale"`
	StaleReason       string           `json:"staleReason,omitempty"`
	StaleWaived       bool             `json:"staleWaived"`
	StaleWaiverReason string           `json:"staleWaiverReason,omitempty"`
	StaleWaiverActor  string           `json:"staleWaiverActor,omitempty"`
	UpdatedAt         time.Time        `json:"updatedAt"`
}

type StageState struct {
	ID                sdd.StageID `json:"id"`
	Name              string      `json:"name"`
	Status            string      `json:"status"`
	RequiredArtifacts []string    `json:"requiredArtifacts"`
	ArtifactCount     int         `json:"artifactCount"`
	StaleCount        int         `json:"staleCount"`
	StaleReason       string      `json:"staleReason,omitempty"`
	BlockingIssues    []string    `json:"blockingIssues"`
	LastUpdated       time.Time   `json:"lastUpdated"`
}

type CreateProjectRequest struct {
	Name          string `json:"name"`
	RepositoryURL string `json:"repositoryUrl"`
	DefaultBranch string `json:"defaultBranch"`
	ProjectType   string `json:"projectType"`
}

type CreateFeatureRequest struct {
	Title            string `json:"title"`
	ShortName        string `json:"shortName"`
	ProblemStatement string `json:"problemStatement"`
}

type WaiveStaleRequest struct {
	Actor  string `json:"actor"`
	Reason string `json:"reason"`
}
