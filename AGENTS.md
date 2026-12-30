# FS-Calculator working agreements

Read the engineer's `PROMPT.md` in full and check [progress](docs/progress.md) for the last completed phase. The prompt is local to the original checkout. Preserve it and existing user work.

- Work only within the explicitly approved phase. Stop for review after each phase, report evidence and outstanding issues, and request explicit approval before starting or delegating the next one.
- Follow the [architecture](docs/architecture.md) and [API contract](docs/api.md). Keep arithmetic in Go. Use mocks only in isolated tests.
- Keep implementation and behavior tests together. Run applicable checks and resolve failures before marking a milestone complete. Record actual results, limitations and the next gate in the progress log.
- Keep changes focused and commits reviewable. Stage only intended files. Keep secrets, dependencies, generated builds and coverage reports out of Git.
- Use one agent by default. Reassess only for independent work with a credible net saving under section 2 of the prompt.
