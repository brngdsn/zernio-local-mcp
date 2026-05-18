# Architecture

`zernio-mcp` is a single-process Node.js MCP server that runs locally and
communicates with its host (Cursor / Claude Desktop) over **stdio**. It is a
thin, stateless wrapper around the Zernio REST API.

## Component diagram

```
            ┌──────────────────────────────┐
  stdio     │   MCP host (Cursor, Claude)  │
 ◄─────────►│                              │
            └──────────────┬───────────────┘
                           │ JSON-RPC over stdio
                           ▼
            ┌──────────────────────────────┐
            │     zernio-mcp (this repo)   │
            │  ┌────────────────────────┐  │
            │  │ McpServer (sdk)        │  │
            │  │  ├─ zernio.accounts.list │
            │  │  ├─ zernio.media.upload_local │
            │  │  ├─ zernio.linkedin.post │
            │  │  └─ zernio.posts.get   │  │
            │  └──────────┬─────────────┘  │
            │             │                │
            │  ┌──────────▼─────────────┐  │
            │  │ ZernioClient (fetch)   │  │
            │  └──────────┬─────────────┘  │
            └─────────────┼────────────────┘
                          │ HTTPS, Bearer auth, x-request-id
                          ▼
          ┌──────────────────────────────────┐
          │   zernio.com/api/v1 (REST)       │
          │   ├─ /accounts                   │
          │   ├─ /media/presign  ──► R2 PUT  │
          │   └─ /posts                      │
          └──────────────────────────────────┘
```

## Boundaries & responsibilities

- **`src/index.ts`** — entrypoint. Loads config, builds server, wires stdio transport, registers SIGINT/SIGTERM shutdown.
- **`src/server.ts`** — `buildServer()` factory. Instantiates `ZernioClient` + registers every tool. Pure function over config; consumed by `index.ts` (prod) and by tests (`InMemoryTransport`).
- **`src/config.ts`** — loads + validates env (`ZERNIO_API_KEY`, optional `ZERNIO_BASE_URL`). Rejects malformed keys and non-HTTPS base URLs at boot.
- **`src/zernio/client.ts`** — `ZernioClient`. Bearer auth, auto `x-request-id` (UUIDv4 per call → leverages Zernio's 5-minute idempotency window), JSON error envelope normalized to `ZernioApiError`.
- **`src/zernio/media.ts`** — pure helper: local-file resolution + MIME detection by extension (image/video/document → matches Zernio's `MediaType`).
- **`src/zernio/types.ts`** — shared Zernio domain types.
- **`src/zernio/errors.ts`** — `ZernioApiError` with status, endpoint, method, payload, request id.
- **`src/tools/*.ts`** — one tool per file. Each exports `<name>Meta` (registration metadata + zod input shape) and `run<Name>()` (handler taking a `ZernioClient`). Handlers never throw to callers — they map errors into MCP `isError: true` results via `result.ts`.

## Interaction model

- **Sync request/response only.** No queues, no webhooks, no background workers.
- **No persistence.** No DB, no cache, no on-disk state.
- **No fan-out.** Each tool call → at most a handful of HTTPS calls to `zernio.com` (presign + PUT + posts).
