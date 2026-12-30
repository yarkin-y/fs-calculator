# Calculator architecture

React and Go run separately during development. In production a single Go process serves the compiled UI and the API from one origin. The [README](../README.md#getting-started) covers both setups.

## Request flow

The default keypad posts one complete expression to `/api/v1/evaluate`. Guided mode posts an operation and its operands to `/api/v1/calculate`. Both [API routes](api.md) are stateless. A bounded recursive descent parser in Go handles grouping and precedence, passing each arithmetic step to the same calculator used by the guided route. The browser edits text and formats returned numbers. There is no history or account data to persist.

| Location | Responsibility |
| --- | --- |
| `frontend/src/components`, `styles` | Semantic form, operation selector, labeled operands, result and feedback |
| `frontend/src/hooks`, `lib` | Interaction state, complete numeric input validation and display formatting |
| `frontend/src/api` | Typed relative Fetch requests, cancellation and runtime response validation |
| `backend/internal/calculator` | Pure Go operations, arity, finite values and domain rules, independent of HTTP |
| `backend/internal/httpapi` | Strict JSON decoding, routing, status mapping and safe JSON responses |
| `backend/cmd/server` | Configuration, static assets, timeouts, structured logging and graceful shutdown |
| `frontend/e2e` | Playwright tests against the running UI and Go service, sharing the frontend toolchain and lockfile |

The keypad edits the current selection or inserts at the caret. After evaluation, an operator at the end starts a new expression with the previous result. Guided mode uses a native radio group. A unary operation hides the second input and omits it from validation and submission. Returning to a binary operation restores the entered text. Mode changes preserve drafts and cancel pending requests. Reset clears both drafts.

The calculator hook owns one active AbortController. Edits, operation changes, mode switches and reset cancel Fetch and clear feedback. A canceled request cannot replace a newer result even if its response arrives late. Duplicate requests are blocked while pending. A 12-second client timeout bounds the wait and preserves inputs for retry. The typed client checks the response media type and finite result, verifies the echoed operation in Guided mode and maps service codes to local messages.

The UI uses tabular numerals, visible focus, a non-color selection cue, touch-friendly targets and live status and error text. CSS adds translucency and respects reduced motion. The [Liquid Glass components](https://github.com/bilalgursen/liquid-glass#the-set) use WebGL2 and Tailwind, with additional UI SDK packages for buttons and inputs. Native controls cover this form without the extra rendering path or dependencies.

## Design trade-offs

- The two POST routes separate a predictable operation-and-operands contract from free-form expressions. The parser accepts a small arithmetic grammar and limits input to 512 characters to bound recursion. Validating and computing in Go keeps the same domain and precision rules in both modes. Each calculation needs a network round trip, so the interface keeps inputs available for retry.
- Binary64 maps directly to Go and browser numbers. It can round decimals and large integers. The UI preserves the returned value for copying and chaining. See the [numeric policy](api.md#numeric-policy) for limits.
- Each request contains the complete calculation. Drafts live in React state until reset or reload. There is no database, user session or calculation history.
- Packaging the assets with the server keeps client and API versions together. An interface change requires a new image. Deploy the application at the origin root because its asset and API paths start with `/`. A public deployment needs HTTPS termination upstream.

## Toolchain decisions

- Target [Go 1.27.5](https://go.dev/doc/devel/release#go1.27.0) with the standard library for HTTP, JSON, math, logging and tests.
- Use [Node.js 24.24.0 LTS with npm 11.21.3](https://nodejs.org/en/download/archive/v24.24.0). This line meets the requirements of [Vite](https://vite.dev/guide/), [Vitest](https://vitest.dev/guide/) and [Playwright](https://playwright.dev/docs/intro#system-requirements).
- React and React DOM 19.3.1, strict TypeScript 6.0.3, Vite 8.4.6, ESLint 10.17.0 and Prettier 3.10.3 are pinned in [package.json](../frontend/package.json). [typescript-eslint 8.79.0](https://registry.npmjs.org/typescript-eslint/8.79.0) requires TypeScript below 6.1.
- Vitest 5.1.2 with matching V8 coverage and React Testing Library 16.3.3 run component tests. Playwright 1.66.1 starts Go and Vite locally or targets the running image with `TEST_CONTAINER=1`. The Chromium suite and focused Firefox and WebKit checks use real API responses. The network recovery test switches the browser context offline and back online.

## Runtime

Go listens on `PORT` (default 8080). It limits request bodies before decoding and uses the standard library's `encoding/json/v2` to reject duplicate names, invalid UTF-8 and unknown fields. Operands are decoded separately so null cannot silently become zero. The pure calculator validates arity and finite values even when called outside HTTP.

HTTP headers have a five-second read deadline. Reads, writes and graceful shutdown each have a ten-second deadline. Idle connections expire after one minute. Structured logs omit query strings and operands. The server sends JSON errors even for unknown paths.

During development Vite on port 5173 proxies `/api` and `/healthz` to Go at `127.0.0.1:8080`. Production uses the same relative URLs on one origin. With `STATIC_DIR` configured, Go requires an index file at startup, serves it at `/` with revalidation, and caches fingerprinted Vite assets under `/assets/` for one year. All other routes go to the JSON API. The page policy restricts scripts and connections to the same origin and allows inline image data for Vite's small SVG assets.

Digest-pinned Node and Go stages build the locked frontend and a statically linked Linux server. The final `scratch` image contains only `/server` and `/public`. Docker sets `STATIC_DIR=/public` and runs the binary as UID and GID 65532. The same executable supports `-healthcheck` to probe the configured port without a shell or curl. There is no separate web server or writable runtime state.
