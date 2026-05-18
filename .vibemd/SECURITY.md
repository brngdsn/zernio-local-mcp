# Security

## Authentication

- **Server side (MCP client → zernio-mcp):** none required. The server runs as a child process of a trusted MCP host (Cursor, Claude Desktop) and is reachable only via the host-owned stdio pipes.
- **Zernio API:** Bearer token via `Authorization: Bearer sk_...` on every request. Key format `sk_` + 64 hex chars (validated at boot).

## Secrets management

- `ZERNIO_API_KEY` is loaded from `.env` via `dotenv` (or any parent environment variable).
- `.env` is in `.gitignore` (verified).
- Key value is **never logged**. The `[zernio-mcp]` boot log and tool result text never include the key. `ZernioApiError` includes the request id and response payload but not the request headers.
- Key rotation: regenerate at [zernio.com/dashboard/api-keys](https://zernio.com/dashboard/api-keys), update `.env`, restart the MCP host.

## Authorization model

- Whatever the Zernio API key can do, the server can do. There is no per-tool ACL inside this MCP. Scope the API key on the Zernio side if least-privilege is needed.

## Input validation

- Every tool's arguments are validated by `zod` before any HTTP call (URL format, ISO 8601 datetime, max-length caption, allowed media kinds).
- LinkedIn-specific business rules enforced server-side in `linkedin-post.ts`:
  - No mixing of media kinds.
  - At most 1 video or 1 document.
  - `publishNow` + `scheduledAt` are mutually exclusive.
  - Either content or media is required.
- MIME detection for local uploads is by extension allow-list. Unknown extensions are rejected.

## Network posture

- No inbound port. No public exposure. No fallback to non-TLS transports.
- Base URL is rejected at boot unless it starts with `https://`.
- Presigned PUT URLs do **not** carry the API key.

## Idempotency / abuse resistance

- Auto `x-request-id: <uuid>` per call → Zernio dedups identical retries within 5 minutes (returns the original post instead of double-posting).
- Zernio also runs a content-hash dedup over 24h; 409 errors are surfaced verbatim (no silent retry).

## Out of scope (deliberately)

- Rate limiting (delegated to Zernio API).
- WAF / CORS (no inbound HTTP surface to defend).
- Compliance frameworks (MVP).

## Threats considered

| Threat | Mitigation |
|---|---|
| Key leak via logs | No key in any log path; structured errors never include request headers. |
| Key leak via git | `.env` is gitignored. `env.sample` contains placeholder only. |
| Replayed double-post on retry | `x-request-id` UUIDv4 per call → Zernio idempotency. |
| Malicious local file path | `resolveLocalFile()` uses `fs.stat`; non-files rejected; extension allow-list. |
| Compromised MCP host | Out of scope — trust boundary is the user's machine. |
