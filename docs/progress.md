# Delivery status

**Phase 6 is approved.** The [roadmap](../ROADMAP.md) records all milestones.

## Phase 6 · Release verification

Verified a clean Git archive of `d204e96` on Windows x64 with Docker Desktop running Linux/amd64 containers. This phase changes documentation only. The application, configuration and dependency lockfile are unchanged.

| Check | Result |
| --- | --- |
| API and UI | All ten [README requests](../README.md#api-examples) returned the expected responses against the rebuilt image, including all seven operations, an expression, health and division by zero. Checked JSON errors for 400, 404, 405 and 413 as well. |
| Go | Module checks, formatting, vet, build, 18 top-level tests and race checks passed. Statement coverage was 89.2% overall, 100% in arithmetic, 97.0% in HTTP and 52.1% in the server command. |
| Frontend | A clean install preserved the lockfile. Formatting, lint, type checks, 60 tests and production build passed. Coverage reached 172/172 statements and 181/183 branches. |
| Integration | All 23 Playwright tests passed twice, once with Go and Vite and once against the production image. Tests covered both modes, all operations, keyboard input, error recovery and four viewport widths across the suite. |
| Deployment | A Docker build without layer cache passed. The container ran as UID 65532 with a read-only filesystem and all capabilities dropped. Verified security and cache headers, health, static assets and shutdown with exit code 0. |
| Repository | Reviewed the tracked files, documentation links, JSON examples, Git diff and ignore rules. No dependencies, generated builds or coverage reports are tracked. The original brief is unchanged. |
| Security and CI | npm audit and govulncheck reported no known vulnerabilities. Gitleaks 8.30.1 reported no leaks in Git history. The workflow passed actionlint. |

The [Phase 5 GitHub Actions run](https://github.com/yarkin-y/fs-calculator/actions/runs/52829777886) was still queued at review time. See [Calculator CI](https://github.com/yarkin-y/fs-calculator/actions/workflows/ci.yml) for hosted results and artifacts by commit. Local reports can be regenerated with the [test commands](../README.md#tests-and-coverage). Mobile checks used emulation. Physical devices, dedicated screen readers and other container architectures remain unverified.

## Phase 5 · Production packaging and CI

- Built and ran the [multi-stage image](../Dockerfile) on Linux/amd64 with Docker Engine 29.8.2. One Go process ran as UID 65532 on a read-only filesystem with all capabilities dropped. Verified page and asset responses, both calculation routes, JSON errors, Docker health, a port override and graceful shutdown.
- All 23 Playwright tests passed against the container and again against the development servers. Both runs used Chromium, Firefox and WebKit.
- Go formatting, module checks, vet, race tests, build and govulncheck passed. Statement coverage was 100% in arithmetic and parsing, 97.0% in HTTP handling and 89.2% overall.
- A clean npm install, formatting, lint, type checking, 60 Vitest tests, production build and audit passed. Frontend coverage measured 100% of statements and 98.9% of branches.
- Validated the [workflow](../.github/workflows/ci.yml) with actionlint. [GitHub Actions](https://github.com/yarkin-y/fs-calculator/actions/workflows/ci.yml) records results by commit and retains both coverage reports for seven days. The workflow does not publish images or deploy the service. Other container architectures remain unverified.

## Phase 4.1 · Keypad and expressions

- Added a default keypad and editable expressions alongside Guided mode. Go parses up to 512 characters per expression and reuses the existing arithmetic functions. The [API contract](api.md) covers grouping, operator precedence, signs, roots and unary percentage conversion.
- Captured desktop and mobile layouts from the running app for the [README](../README.md). Added clipboard requirements and a manual fallback. Both input modes were checked at 320, 390, 768 and 1440 pixels.
- All 23 Playwright checks passed against Go and Vite after a clean install. Chromium ran 19 tests. Firefox and WebKit each ran two smoke tests. Physical devices and dedicated screen readers remain unverified.
- All 60 Vitest tests passed with 100% statement and 98.9% branch coverage. Formatting, lint, type checks, build and npm audit passed.
- Go formatting, module verification, vet, tests, race checks, build and govulncheck passed. Statement coverage was 100% in the arithmetic and expression package and 91.0% overall.

## Phase 4 · Integration and user experience

- All 13 Playwright tests passed in Chromium against Vite and Go after a clean npm install. Two further repetitions passed with two workers (26/26). The suite checks the POST bodies, HTTP responses and displayed values for all seven operations. No API responses are mocked.
- Verified keyboard focus and navigation, invalid input without submission, division by zero and correction, negative square root, offline failure and retry, touch interaction, reset and long results. The Vite health proxy returned the Go health response.
- Inspected 320×568, 390×844, 768×1024 and 1440×900 layouts. Fixed a collapsed unary field and overlapping hint, made the hint accessible, tightened spacing on short screens, preserved long result readability and corrected the stretched background sun. Browser tests now check input and hint geometry, horizontal overflow and touch target sizes.
- Go tests, frontend formatting, lint, strict types, production build and all 56 Vitest tests passed. Frontend coverage reached 123/123 statements and 106/106 branches. npm reported zero known vulnerabilities.
- Touch checks used browser emulation. Physical devices, assistive technology and other browser engines remain unverified. See [end-to-end instructions](../README.md#end-to-end-checks).

## Phase 3 · Frontend

- Implemented all seven operation choices, keyboard submission, responsive glass styling, accessible labels and feedback, input validation, reset, copy and cancellation. The two SVG illustrations are local. The only new dependency is the development tool `@testing-library/user-event`.
- Verified the production TypeScript client directly against the compiled Go API. Node resolved the relative request path to the local service. All seven operation examples and four mathematical error cases passed. This check bypassed the browser and Vite.
- A clean `npm ci` preserved the lockfile. Formatting, lint, type checks, 56 tests and the production build passed. npm reported no known vulnerabilities. Vitest measured 100% statements (123/123) and branches (95/95) across the eight included source files. See the [README](../README.md) for scope and commands.
- The Vite proxy, actual browser interactions, visual layout, mobile usability, keyboard accessibility in a browser and Playwright tests remain for Phase 4.

## Phase 2 · Backend

- Published the original [project brief](../PROMPT.md) with the existing history in the [public repository](https://github.com/yarkin-y/fs-calculator). The default branch is `master`.
- Implemented all seven operations, strict JSON validation, consistent errors, health checks, structured logging, HTTP timeouts and graceful shutdown. The frontend remains the Phase 1 shell.
- Verified the compiled server on port 8080 with the seven README requests, health check, division by negative zero, invalid domain, overflow, null operand, error recovery and a 4,097-byte body.
- Module checks, gofmt, vet, build, all 12 top-level tests and the race detector passed. The shutdown test verified that an active request completes after the listener closes. `govulncheck` v1.11.0 reported no vulnerabilities.
- Go statement coverage was 100% for calculator, 96.9% for HTTP, 50% for the server command and 86.6% overall. No exclusions. The [README](../README.md) lists commands and report locations.

For local Windows race and vulnerability checks, activate the toolchain from Phase 1 below, then run these commands from `backend/`. LLVM-MinGW and govulncheck are user-local tools outside the project.

```powershell
$env:Path = "$toolsRoot\llvm-mingw-20261215-ucrt-x86_64\bin;$toolsRoot\bin;$env:Path"
$env:CC = 'clang'
$env:CGO_ENABLED = '1'
go test -race ./...
govulncheck ./...
```

## Phase 1 · Initialization

- Installed Go 1.27.5 and Node.js 24.24.0 with npm 11.21.3 under the current Windows user after matching both official SHA-256 checksums. No persistent PATH changes. For a new PowerShell session on this machine, run the following before using the [README](../README.md) commands.

```powershell
$toolsRoot = Join-Path $env:LOCALAPPDATA 'Programs\fs-calculator'
$env:Path = "$toolsRoot\node-v24.24.0-win-x64;$toolsRoot\go1.27.5\go\bin;$env:Path"
```

- Initialized the Go module and React/Vite shell. Verified both from a clean copy of the Git index. Go module verification, formatting, vet and build passed. The executable exits successfully. `go test ./...` found no test files. No HTTP listener or calculations exist yet.
- `npm ci` preserved the lockfile. Prettier, ESLint, strict type checking, the production build and one rendering test passed. Vite served the page and transformed entry module with HTTP 200. `npm audit` reported zero known vulnerabilities.
- Coverage reporting worked for the single component statement (1/1) with no branches to measure. Substantive coverage, integration, race testing, container checks and CI remain pending.

## Phase 0 · Inspection on 2026-12-30

- Windows x64, PowerShell 5.1, Git 2.52.0.windows.1. Existing `master` at `553cdaf`, author identity configured, `core.autocrlf=true`, no remote or upstream at inspection. Initial tracked files were `README.md` and `assets/icon.svg`. The engineer approved publishing the original [project brief](../PROMPT.md) after Phase 1.
- Go, Node.js and npm were initially absent. No local C compiler, Playwright or govulncheck detected on PATH. Plan Linux race checks if Windows lacks a compatible C toolchain.
- Docker CLI 29.8.2 is installed. The `desktop-linux` engine pipe was unavailable and the Docker WSL distribution was stopped. Before container checks, start Docker Desktop and confirm the server with `docker version`. Remote CI needs a GitHub remote and an authorized push.
- Reviewed [architecture and toolchain targets](architecture.md) against release and package metadata. Defined the [API contract](api.md).
- Phase 0 checks passed for document links, both routes, four JSON examples, seven operation rows, eleven distinct error mappings and Git whitespace.

**Single-agent execution.** T3 supports child tasks and isolated worktrees. The contract, architecture and project plan share decisions owned by the primary agent. Separate contexts, coordination and review would cost more than the expected savings. Backend and frontend phases must run sequentially. No delegation occurred.
