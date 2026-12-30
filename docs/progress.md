# Delivery status

**Phase 0 complete, awaiting engineer review.** Phase 1 requires explicit authorization. Each subsequent phase has the same stop and review rule.

## Inspection on 2026-12-30

- Windows x64, PowerShell 5.1, Git 2.52.0.windows.1. Existing `master` at `553cdaf`, author identity configured, `core.autocrlf=true`, no remote or upstream. Initial tracked files were `README.md` and `assets/icon.svg`. Preserve both and the untracked `PROMPT.md`. No pre-existing repository agent instructions found.
- Go, Node.js and npm were absent from PATH and checked install locations. No local C compiler, Playwright or govulncheck detected on PATH. Verify `go version`, `node --version` and `npm --version` after provisioning in Phase 1. Plan Linux race checks if Windows lacks a compatible C toolchain.
- Docker CLI 29.8.2 is installed. The `desktop-linux` engine pipe was unavailable and the Docker WSL distribution was stopped. Before container checks, start Docker Desktop and confirm the server with `docker version`. Remote CI needs a GitHub remote and an authorized push.
- Reviewed [architecture and toolchain targets](architecture.md) against release and package metadata. Defined the [API contract](api.md). Application builds, tests, coverage, integration, containers and CI remain unverified.
- Phase 0 checks passed for document links, both routes, four JSON examples, seven operation rows, eleven distinct error mappings and Git whitespace.

**Single-agent execution.** T3 supports child tasks and isolated worktrees. The contract, architecture and project plan share decisions owned by the primary agent. Separate contexts, coordination and review would cost more than the expected savings. Backend and frontend phases must run sequentially. No delegation occurred.

## Remaining milestones

| Phase | Acceptance gate |
| --- | --- |
| 1 · Initialization | Verify toolchains, initialize both projects, lock dependencies, configure scripts, checks, ignores and documentation. Build or start each independently. |
| 2 · Backend | Exercise all seven operations and failures through Go HTTP handlers. Run formatting, vet, tests, race checks, build and coverage. Target ≥90% arithmetic and ≥80% overall statement coverage. |
| 3 · Frontend | Exercise all seven operations against Go. Verify validation, pending, reset, stale responses and recovery with component tests. Pass formatting, lint, types and build. Target ≥80% statements and branches. |
| 4 · Integration | Verify real API traffic, all operations, errors and recovery, keyboard use and rendered layouts at 320, 390, 768 and 1440 px. Run focused Playwright tests. |
| 5 · Deployment and CI | Build and run the non-root image. Smoke-test UI, API and health. Configure least-privilege GitHub Actions for checks, coverage artifacts, builds and end-to-end tests. |
| 6 · Handoff | Verify README instructions and API examples. Rerun gates, record measured coverage, review vulnerabilities, secrets, artifacts, Git diff and all mandatory deliverables. |
