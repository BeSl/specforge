package git

type Provider interface {
	ReadFile(repoID, branch, path string) ([]byte, error)
	WriteFile(repoID, branch, path string, content []byte, message string) error
	CreateBranch(repoID, fromBranch, newBranch string) error
	CreateMergeRequest(repoID, sourceBranch, targetBranch, title, body string) (string, error)
}
