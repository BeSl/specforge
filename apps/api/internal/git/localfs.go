package git

import (
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"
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
