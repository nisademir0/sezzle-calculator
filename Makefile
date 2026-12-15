# Shortcuts for local development. Every target's commands are also listed in the README.

# Same golangci-lint version as CI, run without a global install.
GOLANGCI_LINT ?= go run github.com/golangci/golangci-lint/v2/cmd/golangci-lint@v2.16.0

.PHONY: backend-run frontend-dev test coverage lint docker-up docker-down

## Run the API on http://localhost:8080 (PORT to change it).
backend-run:
	cd backend && go run ./cmd/server

## Run the UI on http://localhost:5173; /api is proxied to the backend.
frontend-dev: frontend/node_modules
	cd frontend && npm run dev

## Run the backend and frontend unit tests.
test: frontend/node_modules
	cd backend && go test ./... -race -cover
	cd frontend && npm test

## Write coverage reports: backend/coverage.html and frontend/coverage/index.html.
coverage: frontend/node_modules
	cd backend && go test ./... -coverprofile=coverage.out && go tool cover -html=coverage.out -o coverage.html
	cd frontend && npm run test:coverage

## Lint and typecheck both layers.
lint: frontend/node_modules
	cd backend && $(GOLANGCI_LINT) run
	cd frontend && npm run lint && npm run typecheck

## Build and start the full stack on http://localhost:3000.
docker-up:
	docker compose up --build

## Stop the full stack.
docker-down:
	docker compose down

# Install frontend dependencies when the lockfile changes.
frontend/node_modules: frontend/package-lock.json
	cd frontend && npm ci
	touch $@
