package git

import "time"

type Provider interface {
	EnsureRepository(repoID, defaultBranch string) error
	ReadFile(repoID, branch, path string) ([]byte, error)
	WriteFile(repoID, branch, path string, content []byte, message string) error
	CreateBranch(repoID, fromBranch, newBranch string) error
	CreateMergeRequest(repoID, sourceBranch, targetBranch, title, body string) (string, error)
	RepositoryState(repoID, baseBranch, branch string) (RepositoryState, error)
	DiffSummary(repoID, baseBranch, compareBranch string) (DiffSummary, error)
}

type RepositoryStatus string

const (
	RepositoryStatusUnknown    RepositoryStatus = "unknown"
	RepositoryStatusClean      RepositoryStatus = "clean"
	RepositoryStatusDirty      RepositoryStatus = "dirty"
	RepositoryStatusConflicted RepositoryStatus = "conflicted"
	RepositoryStatusMissing    RepositoryStatus = "missing"
)

type RepositoryState struct {
	RepoID         string           `json:"repoId"`
	Branch         string           `json:"branch"`
	BaseBranch     string           `json:"baseBranch"`
	Status         RepositoryStatus `json:"status"`
	IsDirty        bool             `json:"isDirty"`
	IsConflicted   bool             `json:"isConflicted"`
	DirtyReason    string           `json:"dirtyReason,omitempty"`
	ConflictReason string           `json:"conflictReason,omitempty"`
	ChangedFiles   int              `json:"changedFiles"`
	AddedFiles     int              `json:"addedFiles"`
	ModifiedFiles  int              `json:"modifiedFiles"`
	DeletedFiles   int              `json:"deletedFiles"`
	Summary        string           `json:"summary"`
	CheckedAt      time.Time        `json:"checkedAt"`
}

type FileChangeType string

const (
	FileChangeAdded    FileChangeType = "added"
	FileChangeModified FileChangeType = "modified"
	FileChangeDeleted  FileChangeType = "deleted"
)

type FileChange struct {
	Path    string         `json:"path"`
	Kind    FileChangeType `json:"kind"`
	Bytes   int            `json:"bytes"`
	Preview string         `json:"preview,omitempty"`
}

type DiffSummary struct {
	RepoID        string       `json:"repoId"`
	BaseBranch    string       `json:"baseBranch"`
	CompareBranch string       `json:"compareBranch"`
	AddedFiles    int          `json:"addedFiles"`
	ModifiedFiles int          `json:"modifiedFiles"`
	DeletedFiles  int          `json:"deletedFiles"`
	Changes       []FileChange `json:"changes"`
	Summary       string       `json:"summary"`
	GeneratedAt   time.Time    `json:"generatedAt"`
}
