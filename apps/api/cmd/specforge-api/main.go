package main

import (
	"log"
	"net/http"
	"os"

	"github.com/specforge/specforge/apps/api/internal/controlplane"
	"github.com/specforge/specforge/apps/api/internal/sandbox"
)

func main() {
	port := os.Getenv("SPECFORGE_API_PORT")
	if port == "" {
		port = "8080"
	}

	sandboxStore := controlplane.NewSandboxStore(sandbox.NewDockerSandboxProvider())
	server := controlplane.NewServer(controlplane.NewStore(), sandboxStore)

	log.Printf("specforge-api listening on :%s", port)
	log.Fatal(http.ListenAndServe(":"+port, server))
}
