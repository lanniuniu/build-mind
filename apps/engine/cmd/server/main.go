package main

import (
	"log"
	"net/http"
	"os"

	"buildmind/engine/internal/transport"
)

func main() {
	port := os.Getenv("ENGINE_PORT")
	if port == "" {
		port = "4100"
	}

	mux := http.NewServeMux()

	mux.HandleFunc("GET /health", func(
		w http.ResponseWriter,
		r *http.Request,
	) {
		w.WriteHeader(http.StatusOK)
		w.Write([]byte(`{"status":"ok"}`))
	})

	mux.Handle("/", transport.NewHandler())

	log.Printf("BuildMind Engine listening on :%s", port)

	log.Fatal(http.ListenAndServe(":"+port, mux))
}
