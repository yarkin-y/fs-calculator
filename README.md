<img src="assets/icon.svg" width="64" height="64" alt="">

# FS-Calculator

FS-Calculator evaluates arithmetic expressions with a React and TypeScript interface and a stateless Go API. Type an expression or use the number pad. For a single operation, choose **Guided** to enter each number separately. Go handles all arithmetic in both modes.

<p align="center">
  <a href="docs/screenshots/desktop.png"><img src="docs/screenshots/desktop.png" width="76%" alt="Desktop calculator showing (48 + 12) × 3 − √(81) with a result of 171"></a>
  <a href="docs/screenshots/mobile.png"><img src="docs/screenshots/mobile.png" width="22%" alt="Mobile calculator showing 125 × (1 + 20%) with a result of 150"></a>
</p>

## Using the calculator

- **Keypad** opens by default. Enter a complete expression and press Enter or **=**. Use parentheses to group operations. For example, `2 + 3 × 4` returns 14 and `(2 + 3) × 4` returns 20.
- **Continue a calculation** by entering an operator at the end of a completed expression. A digit starts a fresh number. Select part of the expression to replace it, or use the backspace key to correct it.
- **Guided** offers addition, subtraction, multiplication, division, powers, square roots and percentages. Tab to the selector and use the arrow keys to change operations. Enter one number for square root or percentage and two for the others. Select **Calculate** or press Enter.
- **Copy** keeps the full displayed precision. [Clipboard access](https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText) generally requires a [secure context](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Secure_Contexts) such as HTTPS or localhost. If the browser blocks access, select the result and copy it manually.

Both modes accept signed decimal numbers and scientific notation such as `-0.25` and `1.5e3`. On touch devices, choose **Full keyboard** in Guided mode if you need a minus sign or `e`. Switching modes keeps your drafts. Editing, switching or resetting cancels a pending request. **Reset** clears both drafts.

## Prerequisites

Use Go 1.27.5 for the backend, plus Node.js 24.24.0 and npm 11.21.3 for the frontend.

```sh
git clone https://github.com/yarkin-y/fs-calculator.git
cd fs-calculator
go version
node --version
npm --version
```

On Windows, use `npm.cmd` in place of `npm` if PowerShell restricts script execution. No environment file or credentials are required.

## Backend

From the repository root, start the API with the Go standard library.

```sh
cd backend
go run ./cmd/server
```

The server listens on all interfaces on port 8080 by default. Set `PORT` to an integer from 1 through 65535 to change it. Ctrl+C or SIGTERM stops new connections and allows active requests up to ten seconds to finish.

### API examples

Run the following in a second POSIX shell. The health check returns `{"status":"ok"}`. The calculation endpoint accepts one JSON object up to 4,096 bytes and returns the operation and numeric result.

```sh
curl -fsS http://localhost:8080/healthz
curl -sS -H 'Content-Type: application/json' -d '{"expression":"(48 + 12) * 3 - sqrt(81)"}' http://localhost:8080/api/v1/evaluate
url=http://localhost:8080/api/v1/calculate
curl -sS -H 'Content-Type: application/json' -d '{"operation":"add","operands":[12,8]}' "$url"
curl -sS -H 'Content-Type: application/json' -d '{"operation":"subtract","operands":[10,4]}' "$url"
curl -sS -H 'Content-Type: application/json' -d '{"operation":"multiply","operands":[6,7]}' "$url"
curl -sS -H 'Content-Type: application/json' -d '{"operation":"divide","operands":[20,4]}' "$url"
curl -sS -H 'Content-Type: application/json' -d '{"operation":"power","operands":[2,8]}' "$url"
curl -sS -H 'Content-Type: application/json' -d '{"operation":"sqrt","operands":[144]}' "$url"
curl -sS -H 'Content-Type: application/json' -d '{"operation":"percentage","operands":[25]}' "$url"
```

The expression request returns `{"result":171}`. Percentage converts a single operand to its value divided by 100. The final request returns HTTP 200 with `{"operation":"percentage","result":0.25}`. Division by either sign of zero returns HTTP 422 with `{"error":{"code":"DIVISION_BY_ZERO","message":"Cannot divide by zero."}}`.

All arithmetic uses finite binary64 values. The server rejects undefined real results, including zero raised to zero. See the [API contract](docs/api.md) for precision limits, operand counts, status codes and error handling.

### Backend checks

Run these from `backend/`. Formatting is clean when `gofmt` prints no paths. Race detection requires cgo and a compatible C compiler. The normal build has no third-party module dependencies.

```sh
go mod verify
gofmt -l .
go vet ./...
go test ./...
go test -race ./...
go test '-coverprofile=coverage.out' ./...
go tool cover '-func=coverage.out'
go tool cover '-html=coverage.out' '-o=coverage.html'
go build ./cmd/server
```

Open `backend/coverage.html` for the statement report. The Phase 4.1 run measured 100% in arithmetic and parsing, 96.1% in HTTP handling, 50% in server startup and lifecycle, and 91.0% overall. The build produces `server` (`server.exe` on Windows).

## Frontend

Leave the Go server running on port 8080. In a second terminal at the repository root, install the locked dependencies and start Vite.

```sh
cd frontend
npm ci
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Vite requires this port and forwards `/api` and `/healthz` requests to `127.0.0.1:8080`. Stop the development server with Ctrl+C.

### Frontend checks

Run these checks from `frontend/`.

```sh
npm run format:check
npm run lint
npm run typecheck
npm test
npm run coverage
npm run build
npm audit
```

The build type-checks the project and writes to `dist/`. Vitest runs numeric input and HTTP client tests alongside React Testing Library interaction tests in jsdom. These tests use simulated network responses. Open `coverage/index.html` for the HTML report or read `coverage/coverage-summary.json` for machine-readable totals.

The Phase 4.1 run passed 60 tests and covered 172/172 statements (100%) and 181/183 branches (98.9%). The thresholds are 80% for both. Coverage includes TypeScript source under `src/` except tests, test setup and `main.tsx`, which only mounts React.

## End-to-end checks

Run these commands from `frontend/` after `npm ci`, with Go on the same terminal's PATH. Stop any manual servers on ports 8080 and 5173 first. Playwright starts Go and Vite, waits for them to respond and shuts them down after the tests.

```sh
npm exec -- playwright install --only-shell chromium firefox webkit
npm run test:e2e
```

The 19 Chromium tests exercise both modes through the real API, check requests and returned results, and cover keyboard navigation, invalid input, mathematical errors and recovery after going offline. Layout tests use 320, 390, 768 and 1440 pixel widths, with touch emulation at the three smaller widths. Firefox and WebKit each run two smoke tests for keypad entry, precedence, chaining, syntax recovery and mode switching. Failed tests retain screenshots and traces under `frontend/test-results/`.

## Project reference

- [Roadmap](ROADMAP.md) tracks the scope and review status of every phase.
- [Architecture](docs/architecture.md) describes the runtime and source layout.
- [API contract](docs/api.md) defines the operations and errors.
- [Progress](docs/progress.md) records verified milestones and outstanding work.

Created in [T3 Code](https://t3.codes).
