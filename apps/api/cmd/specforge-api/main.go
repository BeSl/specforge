package main

import (
	"log"
	"net/http"
	"os"

	"github.com/specforge/specforge/apps/api/internal/controlplane"
)

func main() {
	port := os.Getenv("SPECFORGE_API_PORT")
	if port == "" {
		port = "8080"
	}

	server := controlplane.NewServer(controlplane.NewStore())

	log.Printf("specforge-api listening on :%s", port)
	log.Fatal(http.ListenAndServe(":"+port, server.Handler()))
}
