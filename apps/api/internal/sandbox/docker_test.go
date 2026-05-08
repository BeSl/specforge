package sandbox

import "testing"

func TestDockerSandboxProviderLifecycle(t *testing.T) {
	t.Parallel()

	provider := NewDockerSandboxProvider()
	env, err := provider.Create("proj-1", "feat-1", "specforge/feat-1-checkout")
	if err != nil {
		t.Fatalf("create env: %v", err)
	}

	if err := provider.Start(env.ID); err != nil {
		t.Fatalf("start env: %v", err)
	}
	if err := provider.RunCommand(env.ID, "npm test"); err != nil {
		t.Fatalf("run command: %v", err)
	}
	logs, err := provider.StreamLogs(env.ID)
	if err != nil {
		t.Fatalf("stream logs: %v", err)
	}
	if len(logs) < 2 {
		t.Fatalf("expected logs, got %d", len(logs))
	}

	previewURLs, err := provider.GetPreviewEndpoints(env.ID)
	if err != nil {
		t.Fatalf("preview endpoints: %v", err)
	}
	if len(previewURLs) != 2 {
		t.Fatalf("unexpected preview count: %d", len(previewURLs))
	}

	usage, err := provider.GetResourceUsage(env.ID)
	if err != nil {
		t.Fatalf("resource usage: %v", err)
	}
	if usage.CPUPercent != 0 {
		t.Fatalf("unexpected usage: %+v", usage)
	}
}
