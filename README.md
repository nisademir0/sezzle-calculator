# Sezzle Calculator

A full-stack calculator: a **Go** REST microservice does all the arithmetic with arbitrary-precision decimals, and a **React + TypeScript** single-page app consumes it. It supports addition, subtraction, multiplication and division, plus power, square root and percentage. Clicking a result in the receipt-style history reuses it. The UI works with mouse, touch or keyboard, on desktop and on phones.

## Screenshots

| Desktop | Phone |
|---|---|
| <img src="docs/screenshots/desktop.png" alt="Desktop layout: history panel with receipts next to the calculator" width="560"> | <img src="docs/screenshots/phone.png" alt="Phone layout: calculator with a History button" width="260"> |

## Features

- **Operations**: `+ − × ÷`, plus `xʸ` (integer and fractional exponents), `√` and `%`.
- **Exact decimals**: `0.1 + 0.2 = 0.3`. Results have 8 significant digits, like a pocket calculator, so every result fits on one line of the display. Scientific notation is used for very large or small values.
- **Receipt history**: each chain of calculations is one receipt (`13 + 5 = 18`, `× 2 = 36`). Click a receipt to reuse its result. The app opens with a few example receipts; **Clear** removes them. The history is kept in memory and holds up to 20 receipts.
- **Keyboard shortcuts** for every key (see [below](#keyboard-shortcuts)).
- **Responsive**: on screens 768px and wider the history panel sits next to the calculator. On phones it opens as a bottom sheet.
- **Clear errors**: the display shows friendly messages, e.g. "Can't divide by zero" or "Can't reach the calculator service".

## Quick start with Docker

The only prerequisite is Docker with the daemon running (Docker Desktop on macOS and Windows). You need no Go or Node.

From scratch, in one line:

```bash
git clone https://github.com/nisademir0/sezzle-calculator.git && cd sezzle-calculator && docker compose up --build
```

Inside an existing clone, run `docker compose up --build` (or `make docker-up`).

Open **http://localhost:3000**. Stop with `Ctrl+C`, or run `docker compose down` (`make docker-down`).

How it works:

- Both images are multi-stage builds: the Go binary runs on Alpine, and the static frontend build is served by nginx. Both run as non-root users.
- The backend has a healthcheck on `GET /healthz`, and the frontend container starts only once the backend is healthy.
- nginx serves the UI and proxies `/api` to the backend. Everything is on one origin, so no CORS is needed.

## Local development

Prerequisites: **Go 1.22+**, **Node 22.12+** (Node 24 recommended) and npm.

The two services run separately:

```bash
# Terminal 1: backend → http://localhost:8080 (set PORT to change it)
cd backend && go run ./cmd/server

# Terminal 2: frontend → http://localhost:5173
cd frontend && npm ci && npm run dev
```

The Vite dev server proxies `/api` to `http://localhost:8080`, so open http://localhost:5173.

## Testing and coverage

```bash
# Backend
cd backend && go test ./... -race -cover
go test ./... -coverprofile=coverage.out && go tool cover -html=coverage.out -o coverage.html

# Frontend
cd frontend && npm test
npm run test:coverage            # HTML report in frontend/coverage/index.html
```

Lint and type checks: `golangci-lint run` in `backend/`; `npm run lint` and `npm run typecheck` in `frontend/`.

GitHub Actions runs lint, tests and builds on every push and pull request, and builds both Docker images. Each run uploads the coverage reports as the `backend-coverage` and `frontend-coverage` artifacts on its run page.

Coverage from the latest CI run on `main`:

| Layer | Package / scope | Statements |
|---|---|---|
| Backend | `internal/calculator` (domain logic) | 100% |
| Backend | `internal/api` (HTTP layer) | 100% |
| Backend | `cmd/server` (wiring only, run by hand) | 0% |
| Backend | **total** | **83.9%** |
| Frontend | **total** (statements, branches, functions, lines) | **100%** |

The backend tests are table-driven, with `httptest` for the HTTP layer. The frontend uses Vitest and React Testing Library: pure reducer and history tests, component tests, hook tests, and end-to-end UI scenarios against a mocked API client.

## Makefile shortcuts

| Target | What it does |
|---|---|
| `make backend-run` | `cd backend && go run ./cmd/server` |
| `make frontend-dev` | installs frontend dependencies if needed, then `npm run dev` |
| `make test` | backend `go test ./... -race -cover` and frontend `npm test` |
| `make coverage` | writes `backend/coverage.html` and `frontend/coverage/index.html` |
| `make lint` | `golangci-lint` (the CI version, through `go run`), `npm run lint`, `npm run typecheck` |
| `make docker-up` | `docker compose up --build` |
| `make docker-down` | `docker compose down` |

Make ships with macOS and Linux. On Windows, use the plain commands from the sections above.

## API reference

### `POST /api/v1/calculate`

Request (`Content-Type: application/json`, body up to 1 KiB):

```json
{ "operation": "divide", "operands": ["12", "4"] }
```

Success, `200 OK`:

```json
{ "result": "3" }
```

Every handled error has the same shape:

```json
{ "error": { "code": "DIVISION_BY_ZERO", "message": "Division by zero is not allowed." } }
```

Operands and results are **strings**, so no precision is lost in JSON. An operand is an optional sign, digits, an optional fraction and an optional exponent: `-12`, `0.5`, `1E+20`, `2.5e-3`.

| Operation | Operands | Result |
|---|---|---|
| `add` | 2 | a + b |
| `subtract` | 2 | a − b |
| `multiply` | 2 | a × b |
| `divide` | 2 | a ÷ b |
| `power` | 2 | a ^ b (integer and fractional b) |
| `sqrt` | 1 | √a |
| `percentage` | 2 | a × b ÷ 100 ("b percent of a") |

### `GET /healthz`

Returns `200 OK` with `{"status":"ok"}`. The Docker healthcheck uses it.

### Errors

**400 means the request is malformed; 422 means it is well-formed but cannot be calculated.**

| Status | Code | When |
|---|---|---|
| 400 | `INVALID_JSON` | malformed JSON, wrong types (e.g. a number instead of a string), unknown fields, data after the object |
| 400 | `INVALID_OPERAND` | an operand is not a valid number (including `NaN`, `Infinity`, whitespace, hex, commas) |
| 400 | `INVALID_OPERAND_COUNT` | wrong number of operands for the operation |
| 413 | `PAYLOAD_TOO_LARGE` | body larger than 1 KiB |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | `Content-Type` is not `application/json` |
| 422 | `UNKNOWN_OPERATION` | unknown or missing `operation` |
| 422 | `DIVISION_BY_ZERO` | any zero divisor, and `0 ^ negative` |
| 422 | `NEGATIVE_SQUARE_ROOT` | square root of a negative number |
| 422 | `UNDEFINED_RESULT` | mathematically undefined, e.g. `(-8) ^ 0.5` |
| 422 | `OPERAND_TOO_LARGE` | an operand is over 50 characters or outside 1E-1000 … 1E+1000 |
| 422 | `RESULT_OUT_OF_RANGE` | the result overflows or underflows that range |
| 500 | `INTERNAL_ERROR` | unexpected error or recovered panic |

Unknown paths (404) and wrong methods (405, e.g. `GET /api/v1/calculate`) are answered by Go's `http.ServeMux` itself, with a plain-text body. Every other response is JSON.

### Examples

```bash
curl -s -H 'Content-Type: application/json' \
  -d '{"operation":"add","operands":["0.1","0.2"]}' localhost:8080/api/v1/calculate
# {"result":"0.3"}

curl -s -H 'Content-Type: application/json' \
  -d '{"operation":"divide","operands":["1","3"]}' localhost:8080/api/v1/calculate
# {"result":"0.33333333"}

curl -s -H 'Content-Type: application/json' \
  -d '{"operation":"sqrt","operands":["2"]}' localhost:8080/api/v1/calculate
# {"result":"1.4142136"}

curl -s -H 'Content-Type: application/json' \
  -d '{"operation":"power","operands":["2","0.5"]}' localhost:8080/api/v1/calculate
# {"result":"1.4142136"}

curl -s -H 'Content-Type: application/json' \
  -d '{"operation":"percentage","operands":["200","15"]}' localhost:8080/api/v1/calculate
# {"result":"30"}

curl -s -H 'Content-Type: application/json' \
  -d '{"operation":"multiply","operands":["1E+20","3"]}' localhost:8080/api/v1/calculate
# {"result":"3E+20"}
```

Errors (add `-i` to see the status line):

```bash
curl -s -H 'Content-Type: application/json' \
  -d '{"operation":"divide","operands":["5","0"]}' localhost:8080/api/v1/calculate
# 422 {"error":{"code":"DIVISION_BY_ZERO","message":"Division by zero is not allowed."}}

curl -s -H 'Content-Type: application/json' \
  -d '{"operation":"add","operands":["1","abc"]}' localhost:8080/api/v1/calculate
# 400 {"error":{"code":"INVALID_OPERAND","message":"Operands must be decimal numbers as strings, e.g. \"12.5\" or \"1E+20\"."}}

curl -s -H 'Content-Type: text/plain' \
  -d '{"operation":"add","operands":["1","2"]}' localhost:8080/api/v1/calculate
# 415 {"error":{"code":"UNSUPPORTED_MEDIA_TYPE","message":"Content-Type must be application/json."}}
```

With Docker, use `localhost:3000` instead of `localhost:8080`: nginx proxies `/api`.

## Keyboard shortcuts

| Key | Action |
|---|---|
| `0`–`9` | digit |
| `.` or `,` | decimal point |
| `+` `-` `*` `/` | add, subtract, multiply, divide |
| `^` | power |
| `%` | percentage |
| `S` | square root |
| `N` | toggle sign (±) |
| `Enter` or `=` | equals |
| `Backspace` | delete last digit |
| `Escape` | all clear (closes the history sheet first, if it is open) |

Keys pressed with Ctrl, Cmd or Alt are left to the browser.

## Project structure

```
backend/
  cmd/server/            wiring: config, HTTP server, timeouts, graceful shutdown
  internal/calculator/   domain logic: parsing, limits, operations, formatting (no HTTP)
  internal/api/          HTTP layer: handler, validation, error mapping, middleware, routes
frontend/
  src/api/               typed client: the only place that calls fetch, error messages
  src/state/             pure calculator reducer and receipt history logic
  src/hooks/             useCalculator (reducer + API), useKeyboard
  src/components/        Display, Keypad, AdvancedRow, HistoryPanel, Receipt, HistorySheet
  src/styles/            design tokens, font, global and shared button styles
docs/screenshots/        README images
.github/workflows/       CI: backend, frontend and Docker jobs
docker-compose.yml       full stack on http://localhost:3000
Makefile                 shortcuts for the commands above
```

## Design decisions and assumptions

- **One endpoint with an operation registry.** `POST /api/v1/calculate` takes an operation name. The backend keeps a map of operations, each with its arity and function, so adding one is a single entry. One endpoint per operation would repeat the same validation and error handling seven times.
- **Decimal arithmetic with [`cockroachdb/apd`](https://github.com/cockroachdb/apd).**
  - Binary floating point gives `0.1 + 0.2 = 0.30000000000000004`; decimals give `0.3`.
  - Results are rounded to **8 significant digits** with **half-up rounding**, which is what calculator users expect, e.g. `2000 ÷ 3 = 666.66667`. Eight digits is what a pocket calculator shows. With it, the longest possible result (e.g. `-0.0000012345678`) still fits on one line of the display at its fixed font sizes.
  - Numbers travel as JSON strings, so neither side loses precision.
- **Scientific notation.** Results use plain notation when they have at most 8 integer digits (the precision) and an absolute value of at least `0.000001`. Otherwise they use scientific notation, e.g. `99999999 + 1 = 1E+8`, `1.5E+20` or `1E-7`. Trailing zeros are removed and `-0` becomes `0`. The backend accepts its own scientific output as input, so results can be fed back.
- **Conventions.** `0 ^ 0 = 1`. `0 ^ negative` is a division by zero, because it is `1 ÷ 0ⁿ`. A negative base with a fractional exponent is undefined. `√-0 = 0`.
- **Percentage** means "b percent of a": `200 % 15` is `200 × 15% = 30`, and the UI writes it that way.
- **Status codes.** 400 means the request is malformed; 422 means it is well-formed but cannot be calculated. The full code list is [above](#errors). Messages are for developers; the UI shows its own text based on `code`.
- **Limits** keep arbitrary-precision arithmetic from being used for denial of service:
  - operands are at most 50 characters;
  - operands and results stay within 1E-1000 … 1E+1000;
  - request bodies are at most 1 KiB.

  Huge exponents such as `10 ^ 999999999` are rejected in microseconds.
- **Immediate execution, no operator precedence.** `2 + 3 × 4` gives `20`, like a basic pocket calculator: each operator applies to the running result. This keeps the behaviour predictable and the code small, in line with the assignment's focus on correctness and clarity over extra features.
- **All arithmetic happens on the backend**, including `√` and `%`. The only number the frontend changes itself is the sign (±), and that edits the input rather than calculating. The frontend still validates input so nothing invalid can be typed:
  - one decimal point per number;
  - no leading zeros;
  - the same 50-character limit;
  - keys are locked while a request is in flight.

  The backend's validation is the second line of defence.
- **Receipt history** was added on purpose, as a usability extra beyond the assignment. A basic calculator shows only the last result. The history lets you check earlier calculations and reuse any result in a new one, without retyping it. Each chain of steps is grouped into one receipt, like the paper tape of a desk calculator.
  - A chain continues while you keep operating on the latest result. Typing a new number, ±, AC, picking a receipt, or an error closes it, and the next calculation starts a new receipt.
  - It lives only in the frontend and in memory, so it is lost on reload. Persistence (localStorage or a database) and a history endpoint were left out to keep the scope small. The backend stays a stateless calculation service.
  - It is built as pure functions with their own tests. The app starts with example receipts so that the panel shows what it does on first load; they use the same functions, and their results are what the API returns.
- **Display sizes.** The result line uses one of four fixed font sizes (56/42/32/24px, a little smaller below 360px). The size is picked from the text's width, summed from the measured widths of the font's glyphs. Every 8-digit result fits on one line on screens 360px and wider.
- **CSS Modules and design tokens instead of a UI library.** MUI was considered, but the UI has about 20 buttons. Its default look would have to be overridden anyway, so the dependency is not worth it. All colours, outlines, shadows and radii are CSS custom properties in `src/styles/theme.css`. The Outfit font is bundled from npm, so no request goes to Google Fonts.
- **State** is a pure `useReducer` reducer with no state library. The reducer decides when a calculation is needed, and a small hook sends the request, so every rule can be unit-tested without React or the network.
- **Linting.** The backend uses `golangci-lint` (with `govet`, `staticcheck`, `errcheck`, `gosec` and `revive`) plus `gofmt`. The frontend uses **oxlint**, with React hook rules as errors, and Prettier. The current Vite template ships oxlint and TypeScript 7, and `typescript-eslint` does not support TypeScript 7 yet.
- **No CORS.** In development the Vite dev server proxies `/api`; in Docker nginx does. Both are same-origin.
- **Docker: one image per service, plus Compose.** The assignment mentions a Dockerfile to run both together. Two small images with one job each (a Go binary, and nginx serving static files), started together by `docker compose up`, are the idiomatic way to do that.
- **Operational basics.** The server has read, write and idle timeouts. It shuts down gracefully on SIGINT/SIGTERM. Its minimal `slog` logging covers start, shutdown and every 500, with no per-request logs.

## AI usage

This project was built with the help of AI tools. The prompts used are listed in [PROMPTS.md](PROMPTS.md).
