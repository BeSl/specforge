package main

import (
	"encoding/json"
	"log"
	"net/http"
	"os"

	sdd "github.com/specforge/specforge/packages/sdd-core"
)

type HealthResponse struct {
	Status  string `json:"status"`
	Service string `json:"service"`
}

type StageListResponse struct {
	Stages []sdd.StageID `json:"stages"`
}

func main() {
	port := os.Getenv("SPECFORGE_API_PORT")
	if port == "" {
		port = "8080"
	}

	mux := http.NewServeMux()
	mux.HandleFunc("/healthz", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(HealthResponse{Status: "ok", Service: "specforge-api"})
	})

	mux.HandleFunc("/api/v1/stages", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(StageListResponse{Stages: sdd.AllStages()})
	})

	log.Printf("specforge-api listening on :%s", port)
	log.Fatal(http.ListenAndServe(":"+port, mux))
}
