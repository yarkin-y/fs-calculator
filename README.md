<img src="assets/icon.svg" width="64" height="64" alt="">

# FS-Calculator

FS-Calculator is a React and Go project for a seven-operation calculator. The current milestone provides a buildable workspace. The frontend renders a heading, and the Go executable exits without starting a listener. Arithmetic, HTTP endpoints and the calculator controls are pending.

## Prerequisites

Use Go 1.27.5, Node.js 24.24.0 and npm 11.21.3. Run the following checks from a checkout of the repository.

```sh
go version
node --version
npm --version
```

On Windows, use `npm.cmd` in place of `npm` if PowerShell restricts script execution. No environment file or credentials are required.

## Frontend

From the repository root, install the locked dependencies and start Vite.

```sh
cd frontend
npm ci
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The port must be available. Stop the development server with Ctrl+C.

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

The build type-checks the project and writes to `dist/`. Vitest runs the React Testing Library smoke test in jsdom. Open `coverage/index.html` for the HTML report or read `coverage/coverage-summary.json` for machine-readable totals.

The statement and branch thresholds are each 80%. Coverage includes TypeScript source under `src/` except tests, test setup and `main.tsx`, which only mounts React. The initial component has one executable statement and no branches.

## Backend

From the repository root, verify and compile the Go entry point.

```sh
cd backend
go mod verify
gofmt -l .
go vet ./...
go test ./...
go build ./cmd/server
```

Formatting is clean when `gofmt` prints no paths. The module has no external dependencies or tests yet. The build produces `server` (`server.exe` on Windows).

## Project reference

- [Architecture](docs/architecture.md) describes the proposed runtime and source layout.
- [API contract](docs/api.md) defines the planned operations and errors.
- [Progress](docs/progress.md) records verified milestones and outstanding work.

Created in [T3 Code](https://t3.codes).
