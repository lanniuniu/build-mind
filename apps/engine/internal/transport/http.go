package transport

import (
	"encoding/json"
	"net/http"

	"buildmind/engine/internal/calculator"
	"buildmind/engine/internal/domain"
)

func NewHandler() http.Handler {
	mux := http.NewServeMux()

	mux.HandleFunc("POST /internal/v1/calculate", calculateHandler)

	return mux
}

func calculateHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")

	var req domain.CalculateRequest

	decoder := json.NewDecoder(r.Body)
	decoder.DisallowUnknownFields()

	if err := decoder.Decode(&req); err != nil {
		http.Error(w, `{"message":"Invalid request"}`, http.StatusBadRequest)
		return
	}

	result, err := calculator.Calculate(req)
	if err != nil {
		http.Error(w, `{"message":"Calculation failed"}`, http.StatusBadRequest)
		return
	}

	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(result)
}
