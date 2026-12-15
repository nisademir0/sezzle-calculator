// Package api is the HTTP layer of the calculator service: it decodes and
// validates requests, calls the calculator and encodes JSON responses.
package api

// calculateRequest is the body of POST /api/v1/calculate.
// Operands are decimal strings so no precision is lost in JSON.
type calculateRequest struct {
	Operation string   `json:"operation"`
	Operands  []string `json:"operands"`
}

// calculateResponse is the success body of POST /api/v1/calculate.
type calculateResponse struct {
	Result string `json:"result"`
}

// errorResponse is the body of every handled error.
type errorResponse struct {
	Error errorBody `json:"error"`
}

// errorBody carries a stable, machine-readable code and a developer-facing message.
type errorBody struct {
	Code    string `json:"code"`
	Message string `json:"message"`
}

// healthResponse is the body of GET /healthz.
type healthResponse struct {
	Status string `json:"status"`
}
