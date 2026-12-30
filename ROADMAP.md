# FS-Calculator roadmap

Phase 4.1 is ready for review. Phase 5 requires explicit approval. The [project brief](PROMPT.md) defines the original scope and [progress log](docs/progress.md) records validation results and limitations.

| Phase | Status | Scope and acceptance criteria |
| --- | --- | --- |
| 0 · Environment and design | Approved | Inspect the workspace, choose tools and execution strategy, and define the [architecture](docs/architecture.md), numerical policy and [API contract](docs/api.md). |
| 1 · Initialization | Approved | Establish the Go module, React and TypeScript workspace, dependency lockfile, test runner and formatting tools. Verify independent builds. |
| 2 · Backend | Approved | Implement seven operations, strict JSON requests, health checks and graceful shutdown. Verify arithmetic and HTTP behavior, race safety and coverage. |
| 3 · Frontend | Approved | Deliver responsive, accessible controls with typed requests, validation, cancellation and retry. Verify the client against Go and run component tests. |
| 4 · Integration | Partially accepted | Exercise the real services through Chromium. Check all operations, keyboard input, error recovery and four viewport widths. Address the requested follow-up in 4.1. |
| 4.1 · Keypad and expressions | Awaiting review | Make the number pad the default, retain guided entry, evaluate chained expressions and parentheses in Go, add Firefox and WebKit smoke tests, publish desktop and mobile screenshots, and document clipboard requirements. |
| 5 · Packaging and CI | Pending approval | Build and run one non-root container serving the UI, API and health route. Verify the running image and configure GitHub Actions checks and coverage artifacts. |
| 6 · Release verification | Pending approval | Reproduce setup, examples, tests, coverage and deployment. Review documentation, security findings, tracked files and the complete handoff checklist. |

Update this table at each milestone or scope change. Record the evidence in the progress log and ask for review before starting the next phase.
