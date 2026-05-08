package git

import (
	"os"
	"path/filepath"
	"testing"
)

func TestLocalFilesystemProviderReadWriteAndBranch(t *testing.T) {
	t.Parallel()

	root := t.TempDir()
	provider := NewLocalFilesystemProvider(root)
	repoID := "demo-repo"

	sourceBranchDir := filepath.Join(root, repoID, ".specforge", "branches", "main")
	if err := os.MkdirAll(sourceBranchDir, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(sourceBranchDir, "research.md"), []byte("Research content"), 0o644); err != nil {
		t.Fatal(err)
	}

	if err := provider.CreateBranch(repoID, "main", "specforge/001-payment-flow"); err != nil {
		t.Fatalf("create branch: %v", err)
	}

	data, err := provider.ReadFile(repoID, "specforge/001-payment-flow", "research.md")
	if err != nil {
		t.Fatalf("read file: %v", err)
	}
	if string(data) != "Research content" {
		t.Fatalf("unexpected content: %q", data)
	}

	if err := provider.WriteFile(repoID, "specforge/001-payment-flow", "spec/SPEC.md", []byte("Spec content"), "spec: add spec"); err != nil {
		t.Fatalf("write file: %v", err)
	}

	written, err := os.ReadFile(filepath.Join(root, repoID, ".specforge", "branches", "specforge-001-payment-flow", "spec", "SPEC.md"))
	if err != nil {
		t.Fatalf("verify write: %v", err)
	}
	if string(written) != "Spec content" {
		t.Fatalf("unexpected written content: %q", written)
	}
}

func TestLocalFilesystemProviderCreateMergeRequest(t *testing.T) {
	t.Parallel()

	root := t.TempDir()
	provider := NewLocalFilesystemProvider(root)

	path, err := provider.CreateMergeRequest("demo-repo", "specforge/001-payment-flow", "main", "Payment flow", "Ready for review")
	if err != nil {
		t.Fatalf("create mr: %v", err)
	}
	if filepath.Ext(path) != ".md" {
		t.Fatalf("unexpected mr path: %q", path)
	}

	data, err := os.ReadFile(path)
	if err != nil {
		t.Fatalf("read mr: %v", err)
	}
	if len(data) == 0 {
		t.Fatal("mr file is empty")
	}
}

func TestLocalFilesystemProviderRepositoryStateAndDiffSummary(t *testing.T) {
	t.Parallel()

	root := t.TempDir()
	provider := NewLocalFilesystemProvider(root)
	repoID := "demo-repo"

	if err := provider.EnsureRepository(repoID, "main"); err != nil {
		t.Fatalf("ensure repo: %v", err)
	}

	mainBranchDir := filepath.Join(root, repoID, ".specforge", "branches", "main")
	if err := os.WriteFile(filepath.Join(mainBranchDir, "research.md"), []byte("Research content"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(mainBranchDir, "notes.md"), []byte("Notes"), 0o644); err != nil {
		t.Fatal(err)
	}

	if err := provider.CreateBranch(repoID, "main", "specforge/001-payment-flow"); err != nil {
		t.Fatalf("create branch: %v", err)
	}

	featureRoot := filepath.Join(root, repoID, ".specforge", "branches", "specforge-001-payment-flow")
	if err := os.WriteFile(filepath.Join(featureRoot, "research.md"), []byte("Updated research content"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.MkdirAll(filepath.Join(featureRoot, "spec"), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(featureRoot, "spec", "SPEC.md"), []byte("Spec content"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := os.Remove(filepath.Join(featureRoot, "notes.md")); err != nil {
		t.Fatal(err)
	}

	diff, err := provider.DiffSummary(repoID, "main", "specforge/001-payment-flow")
	if err != nil {
		t.Fatalf("diff summary: %v", err)
	}
	if diff.AddedFiles != 1 || diff.ModifiedFiles != 1 || diff.DeletedFiles != 1 {
		t.Fatalf("unexpected diff summary: %+v", diff)
	}

	state, err := provider.RepositoryState(repoID, "main", "specforge/001-payment-flow")
	if err != nil {
		t.Fatalf("repository state: %v", err)
	}
	if state.Status != RepositoryStatusDirty {
		t.Fatalf("unexpected state: %+v", state)
	}

	stateDir := filepath.Join(root, repoID, ".specforge", "state")
	if err := os.MkdirAll(stateDir, 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(stateDir, "specforge-001-payment-flow.conflict"), []byte("merge conflict in research.md"), 0o644); err != nil {
		t.Fatal(err)
	}

	state, err = provider.RepositoryState(repoID, "main", "specforge/001-payment-flow")
	if err != nil {
		t.Fatalf("repository state with conflict: %v", err)
	}
	if state.Status != RepositoryStatusConflicted {
		t.Fatalf("expected conflicted state: %+v", state)
	}
}
