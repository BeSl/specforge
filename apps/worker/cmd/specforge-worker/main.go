package main

import (
	"log"

	"github.com/specforge/specforge/apps/worker/internal/sandboxjob"
)

func main() {
	executor := sandboxjob.NewLocalExecutor()
	presets := sandboxjob.StaticPresetCatalog{}.Presets()
	log.Printf("specforge-worker started: executor=%T presets=%d", executor, len(presets))
	select {}
}
