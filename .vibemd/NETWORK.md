# Network

## Topology

```
Cursor/Claude ──[stdio, JSON-RPC]── zernio-mcp ──[HTTPS]── zernio.com/api/v1
                                                          │
                                                          └─[HTTPS]── *.r2.cloudflarestorage.com (presigned PUT)
```

- **Transport (server-side):** stdio only. The process is spawned as a child of the MCP host; it has **no listening port** and **no inbound network surface**.
- **Egress:** outbound HTTPS to two hosts:
  1. `https://zernio.com` (configurable via `ZERNIO_BASE_URL`, must remain `https://`).
  2. Presigned upload URL host returned by Zernio (currently `*.r2.cloudflarestorage.com`).
- **TLS:** all outbound calls use native Node 22 `fetch` with system trust store. Non-HTTPS base URLs are rejected at boot in `config.ts`.

## Endpoints used

| Method | URL | Purpose | Auth |
|---|---|---|---|
| `GET`  | `/v1/accounts` | List connected accounts | Bearer |
| `POST` | `/v1/media/presign` | Get presigned upload URL | Bearer |
| `PUT`  | (presigned URL) | Upload bytes to object storage | None (URL is the credential) |
| `POST` | `/v1/posts` | Create / schedule post | Bearer |
| `GET`  | `/v1/posts/{id}` | Read post status | Bearer |

## Headers

- `Authorization: Bearer sk_...` on every Zernio call.
- `x-request-id: <uuid>` auto-generated per call. Engages Zernio's 5-minute same-request idempotency window so a transient retry never double-posts.
- `Content-Type: application/json` only when there is a body.
- **No** `Authorization` header on PUTs to presigned URLs (the URL itself is signed).

## Environment differences

- **Local dev / prod:** identical. The server is local-only by design; there are no remote deployments to differentiate.
