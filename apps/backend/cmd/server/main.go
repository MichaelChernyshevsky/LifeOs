package main

import (
	"log"
	"net/http"
)

func main() {
	mux := http.NewServeMux()
	mux.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte(`{"status":"ok","service":"lifeos-backend"}`))
	})

	log.Println("LifeOS backend listening on :6000")
	log.Fatal(http.ListenAndServe(":6000", mux))
}
