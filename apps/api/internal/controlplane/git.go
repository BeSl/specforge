package controlplane

import (
	"fmt"
	"strings"

	"github.com/specforge/specforge/apps/api/internal/git"
)

type GitStore struct {
	provider git.Provider
}

func NewGitStore(provider git.Provider) *GitStore {
	return &GitStore{provider: provider}
}

func (s *GitStore) EnsureProject(projectID, defaultBranch string) error {
	return s.provider.EnsureRepository(projectID, defaultBranch)
}

func (s *GitStore) CreateFeatureWorkspace(projectID string, feature Feature, defaultBranch string) error {
	if err := s.provider.CreateBranch(projectID, defaultBranch, feature.Branch); err != nil {
		return err
	}

	researchPath := fmt.Sprintf("specs/%s-%s/research.md", feature.ID, feature.ShortName)
	content := strings.Builder{}
	content.WriteString("# Research\n\n")
	content.WriteString("Feature: ")
	content.WriteString(feature.Title)
	content.WriteString("\n\n")
	if strings.TrimSpace(feature.ProblemStatement) != "" {
		content.WriteString(feature.ProblemStatement)
		content.WriteString("\n")
	}

	return s.provider.WriteFile(projectID, feature.Branch, researchPath, []byte(content.String()), "spec: seed research workspace")
}

func (s *GitStore) RepositoryState(projectID, baseBranch, branch string) (git.RepositoryState, error) {
	return s.provider.RepositoryState(projectID, baseBranch, branch)
}

func (s *GitStore) DiffSummary(projectID, baseBranch, compareBranch string) (git.DiffSummary, error) {
	return s.provider.DiffSummary(projectID, baseBranch, compareBranch)
}
