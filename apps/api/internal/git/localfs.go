package git

import (
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"time"
)

type LocalFilesystemProvider struct {
	RootDir string
}

func NewLocalFilesystemProvider(rootDir string) *LocalFilesystemProvider {
	return &LocalFilesystemProvider{RootDir: rootDir}
}

func (p *LocalFilesystemProvider) ReadFile(repoID, branch, path string) ([]byte, error) {
	target, err := p.resolve(repoID, branch, path)
	if err != nil {
		return nil, err
	}

	return os.ReadFile(target)
}

func (p *LocalFilesystemProvider) EnsureRepository(repoID, defaultBranch string) error {
	if strings.TrimSpace(defaultBranch) == "" {
		return errors.New("default branch is required")
	}

	branchesRoot, err := p.repoPath(repoID, ".specforge", "branches")
	if err != nil {
		return err
	}
	if err := os.MkdirAll(branchesRoot, 0o755); err != nil {
		return err
	}
	defaultRoot, err := p.branchRoot(repoID, defaultBranch)
	if err != nil {
		return err
	}
	if _, err := os.Stat(defaultRoot); os.IsNotExist(err) {
		if err := os.MkdirAll(defaultRoot, 0o755); err != nil {
			return err
		}
	}
	stateRoot, err := p.repoPath(repoID, ".specforge", "state")
	if err != nil {
		return err
	}
	return os.MkdirAll(stateRoot, 0o755)
}

func (p *LocalFilesystemProvider) WriteFile(repoID, branch, path string, content []byte, message string) error {
	if strings.TrimSpace(message) == "" {
		return errors.New("commit message is required")
	}

	target, err := p.resolve(repoID, branch, path)
	if err != nil {
		return err
	}

	if err := os.MkdirAll(filepath.Dir(target), 0o755); err != nil {
		return err
	}

	return os.WriteFile(target, content, 0o644)
}

func (p *LocalFilesystemProvider) CreateBranch(repoID, fromBranch, newBranch string) error {
	sourceRoot, err := p.branchRoot(repoID, fromBranch)
	if err != nil {
		return err
	}

	if _, err := os.Stat(sourceRoot); err != nil {
		if os.IsNotExist(err) {
			return fmt.Errorf("source branch %q not found", fromBranch)
		}
		return err
	}

	targetRoot, err := p.branchRoot(repoID, newBranch)
	if err != nil {
		return err
	}

	if _, err := os.Stat(targetRoot); err == nil {
		return fmt.Errorf("branch %q already exists", newBranch)
	} else if !os.IsNotExist(err) {
		return err
	}

	return copyTree(sourceRoot, targetRoot)
}

func (p *LocalFilesystemProvider) CreateMergeRequest(repoID, sourceBranch, targetBranch, title, body string) (string, error) {
	if strings.TrimSpace(title) == "" {
		return "", errors.New("title is required")
	}

	mrDir, err := p.repoPath(repoID, ".specforge", "merge-requests")
	if err != nil {
		return "", err
	}
	if err := os.MkdirAll(mrDir, 0o755); err != nil {
		return "", err
	}

	slug := slugify(title)
	if slug == "" {
		slug = "merge-request"
	}

	path := filepath.Join(mrDir, fmt.Sprintf("%s.md", slug))
	content := strings.Builder{}
	content.WriteString("# ")
	content.WriteString(title)
	content.WriteString("\n\n")
	content.WriteString("Source: ")
	content.WriteString(sourceBranch)
	content.WriteString("\nTarget: ")
	content.WriteString(targetBranch)
	content.WriteString("\n\n")
	content.WriteString(body)
	content.WriteString("\n")

	if err := os.WriteFile(path, []byte(content.String()), 0o644); err != nil {
		return "", err
	}

	return path, nil
}

func (p *LocalFilesystemProvider) RepositoryState(repoID, baseBranch, branch string) (RepositoryState, error) {
	if strings.TrimSpace(baseBranch) == "" {
		baseBranch = "main"
	}
	if strings.TrimSpace(branch) == "" {
		branch = baseBranch
	}

	state := RepositoryState{
		RepoID:     repoID,
		Branch:     branch,
		BaseBranch: baseBranch,
		Status:     RepositoryStatusUnknown,
		CheckedAt:  time.Now().UTC(),
	}

	branchRoot, err := p.branchRoot(repoID, branch)
	if err != nil {
		return state, err
	}
	if _, err := os.Stat(branchRoot); os.IsNotExist(err) {
		state.Status = RepositoryStatusMissing
		state.Summary = "branch is missing"
		return state, nil
	} else if err != nil {
		return state, err
	}

	dirtyReason, conflictedReason, err := p.readStateMarkers(repoID, branch)
	if err != nil {
		return state, err
	}
	diff, err := p.DiffSummary(repoID, baseBranch, branch)
	if err != nil {
		return state, err
	}

	state.AddedFiles = diff.AddedFiles
	state.ModifiedFiles = diff.ModifiedFiles
	state.DeletedFiles = diff.DeletedFiles
	state.ChangedFiles = len(diff.Changes)
	state.Summary = diff.Summary
	if conflictedReason != "" {
		state.Status = RepositoryStatusConflicted
		state.IsConflicted = true
		state.ConflictReason = conflictedReason
		return state, nil
	}
	if dirtyReason != "" {
		state.Status = RepositoryStatusDirty
		state.IsDirty = true
		state.DirtyReason = dirtyReason
		return state, nil
	}
	if state.ChangedFiles == 0 {
		state.Status = RepositoryStatusClean
	} else {
		state.Status = RepositoryStatusDirty
		state.IsDirty = true
		state.DirtyReason = "branch differs from base branch"
	}
	return state, nil
}

func (p *LocalFilesystemProvider) DiffSummary(repoID, baseBranch, compareBranch string) (DiffSummary, error) {
	if strings.TrimSpace(baseBranch) == "" {
		baseBranch = "main"
	}
	if strings.TrimSpace(compareBranch) == "" {
		return DiffSummary{}, errors.New("compare branch is required")
	}

	baseRoot, err := p.branchRoot(repoID, baseBranch)
	if err != nil {
		return DiffSummary{}, err
	}
	compareRoot, err := p.branchRoot(repoID, compareBranch)
	if err != nil {
		return DiffSummary{}, err
	}

	baseFiles, err := collectFiles(baseRoot)
	if err != nil {
		return DiffSummary{}, err
	}
	compareFiles, err := collectFiles(compareRoot)
	if err != nil {
		return DiffSummary{}, err
	}

	summary := DiffSummary{
		RepoID:        repoID,
		BaseBranch:    baseBranch,
		CompareBranch: compareBranch,
		GeneratedAt:   time.Now().UTC(),
	}

	changePaths := make([]string, 0, len(baseFiles)+len(compareFiles))
	for path := range baseFiles {
		changePaths = append(changePaths, path)
	}
	for path := range compareFiles {
		if _, ok := baseFiles[path]; !ok {
			changePaths = append(changePaths, path)
		}
	}
	sortStrings(changePaths)

	seen := make(map[string]struct{}, len(changePaths))
	for _, path := range changePaths {
		if _, ok := seen[path]; ok {
			continue
		}
		seen[path] = struct{}{}

		baseContent, baseOK := baseFiles[path]
		compareContent, compareOK := compareFiles[path]
		switch {
		case !baseOK && compareOK:
			summary.AddedFiles++
			summary.Changes = append(summary.Changes, FileChange{
				Path:    path,
				Kind:    FileChangeAdded,
				Bytes:   len(compareContent),
				Preview: previewText(compareContent),
			})
		case baseOK && !compareOK:
			summary.DeletedFiles++
			summary.Changes = append(summary.Changes, FileChange{
				Path:    path,
				Kind:    FileChangeDeleted,
				Bytes:   len(baseContent),
				Preview: previewText(baseContent),
			})
		case baseOK && compareOK && !bytesEqual(baseContent, compareContent):
			summary.ModifiedFiles++
			summary.Changes = append(summary.Changes, FileChange{
				Path:    path,
				Kind:    FileChangeModified,
				Bytes:   len(compareContent),
				Preview: previewText(compareContent),
			})
		}
	}

	summary.Summary = fmt.Sprintf("%d added, %d modified, %d deleted", summary.AddedFiles, summary.ModifiedFiles, summary.DeletedFiles)
	return summary, nil
}

func (p *LocalFilesystemProvider) resolve(repoID, branch, path string) (string, error) {
	root, err := p.branchRoot(repoID, branch)
	if err != nil {
		return "", err
	}

	cleanPath, err := sanitizeRelativePath(path)
	if err != nil {
		return "", err
	}

	return filepath.Join(root, cleanPath), nil
}

func (p *LocalFilesystemProvider) repoPath(repoID string, parts ...string) (string, error) {
	if strings.TrimSpace(p.RootDir) == "" {
		return "", errors.New("root dir is required")
	}
	if strings.TrimSpace(repoID) == "" {
		return "", errors.New("repoID is required")
	}

	segments := make([]string, 0, 2+len(parts))
	segments = append(segments, p.RootDir, repoID)
	segments = append(segments, parts...)
	root := filepath.Join(segments...)
	return root, nil
}

func (p *LocalFilesystemProvider) branchRoot(repoID, branch string) (string, error) {
	return p.repoPath(repoID, ".specforge", "branches", sanitizeBranch(branch))
}

func (p *LocalFilesystemProvider) readStateMarkers(repoID, branch string) (string, string, error) {
	stateRoot, err := p.repoPath(repoID, ".specforge", "state")
	if err != nil {
		return "", "", err
	}
	dirtyPath := filepath.Join(stateRoot, sanitizeBranch(branch)+".dirty")
	conflictPath := filepath.Join(stateRoot, sanitizeBranch(branch)+".conflict")

	dirtyReason, _ := readOptionalText(dirtyPath)
	conflictReason, _ := readOptionalText(conflictPath)
	return dirtyReason, conflictReason, nil
}

func sanitizeBranch(branch string) string {
	branch = strings.TrimSpace(branch)
	branch = strings.ReplaceAll(branch, string(os.PathSeparator), "-")
	branch = strings.ReplaceAll(branch, "..", "-")
	return branch
}

func sanitizeRelativePath(path string) (string, error) {
	path = strings.TrimSpace(path)
	if path == "" {
		return "", errors.New("path is required")
	}

	clean := filepath.Clean(filepath.FromSlash(path))
	if clean == "." || strings.HasPrefix(clean, "..") || filepath.IsAbs(clean) {
		return "", fmt.Errorf("invalid path %q", path)
	}
	return filepath.ToSlash(clean), nil
}

func collectFiles(root string) (map[string][]byte, error) {
	out := make(map[string][]byte)
	if _, err := os.Stat(root); os.IsNotExist(err) {
		return out, nil
	}
	err := filepath.Walk(root, func(path string, info os.FileInfo, walkErr error) error {
		if walkErr != nil {
			return walkErr
		}
		if info.IsDir() {
			return nil
		}
		rel, err := filepath.Rel(root, path)
		if err != nil {
			return err
		}
		if strings.HasPrefix(rel, ".specforge") {
			return nil
		}
		data, err := os.ReadFile(path)
		if err != nil {
			return err
		}
		out[filepath.ToSlash(rel)] = data
		return nil
	})
	return out, err
}

func previewText(data []byte) string {
	text := strings.TrimSpace(string(data))
	if len(text) > 160 {
		return text[:160]
	}
	return text
}

func readOptionalText(path string) (string, bool) {
	data, err := os.ReadFile(path)
	if err != nil {
		return "", false
	}
	return strings.TrimSpace(string(data)), true
}

func bytesEqual(a, b []byte) bool {
	if len(a) != len(b) {
		return false
	}
	for i := range a {
		if a[i] != b[i] {
			return false
		}
	}
	return true
}

func sortStrings(values []string) {
	for i := 0; i < len(values); i++ {
		for j := i + 1; j < len(values); j++ {
			if values[j] < values[i] {
				values[i], values[j] = values[j], values[i]
			}
		}
	}
}

func copyTree(sourceRoot, targetRoot string) error {
	if err := os.MkdirAll(targetRoot, 0o755); err != nil {
		return err
	}

	return filepath.Walk(sourceRoot, func(path string, info os.FileInfo, walkErr error) error {
		if walkErr != nil {
			return walkErr
		}
		rel, err := filepath.Rel(sourceRoot, path)
		if err != nil {
			return err
		}
		if rel == "." {
			return nil
		}

		target := filepath.Join(targetRoot, rel)
		if info.IsDir() {
			return os.MkdirAll(target, info.Mode())
		}

		data, err := os.ReadFile(path)
		if err != nil {
			return err
		}
		if err := os.MkdirAll(filepath.Dir(target), 0o755); err != nil {
			return err
		}
		return os.WriteFile(target, data, info.Mode())
	})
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
