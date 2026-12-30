# Delivery status

**Phase 1 complete, awaiting engineer review.** Phase 0 was approved. Stop here until the engineer explicitly authorizes Phase 2. Each subsequent phase has the same review rule.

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

- Windows x64, PowerShell 5.1, Git 2.52.0.windows.1. Existing `master` at `553cdaf`, author identity configured, `core.autocrlf=true`, no remote or upstream. Initial tracked files were `README.md` and `assets/icon.svg`. Preserve both and the untracked `PROMPT.md`. No pre-existing repository agent instructions found.
- Go, Node.js and npm were initially absent. No local C compiler, Playwright or govulncheck detected on PATH. Plan Linux race checks if Windows lacks a compatible C toolchain.
- Docker CLI 29.8.2 is installed. The `desktop-linux` engine pipe was unavailable and the Docker WSL distribution was stopped. Before container checks, start Docker Desktop and confirm the server with `docker version`. Remote CI needs a GitHub remote and an authorized push.
- Reviewed [architecture and toolchain targets](architecture.md) against release and package metadata. Defined the [API contract](api.md).
- Phase 0 checks passed for document links, both routes, four JSON examples, seven operation rows, eleven distinct error mappings and Git whitespace.

**Single-agent execution.** T3 supports child tasks and isolated worktrees. The contract, architecture and project plan share decisions owned by the primary agent. Separate contexts, coordination and review would cost more than the expected savings. Backend and frontend phases must run sequentially. No delegation occurred.

## Remaining milestones

| Phase | Acceptance gate |
| --- | --- |
| 2 · Backend | Exercise all seven operations and failures through Go HTTP handlers. Run formatting, vet, tests, race checks, build and coverage. Target ≥90% arithmetic and ≥80% overall statement coverage. |
| 3 · Frontend | Exercise all seven operations against Go. Verify validation, pending, reset, stale responses and recovery with component tests. Pass formatting, lint, types and build. Target ≥80% statements and branches. |
| 4 · Integration | Verify real API traffic, all operations, errors and recovery, keyboard use and rendered layouts at 320, 390, 768 and 1440 px. Run focused Playwright tests. |
| 5 · Deployment and CI | Build and run the non-root image. Smoke-test UI, API and health. Configure least-privilege GitHub Actions for checks, coverage artifacts, builds and end-to-end tests. |
| 6 · Handoff | Verify README instructions and API examples. Rerun gates, record measured coverage, review vulnerabilities, secrets, artifacts, Git diff and all mandatory deliverables. |
