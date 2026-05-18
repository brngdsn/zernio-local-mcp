# Integrations

## Zernio API (external)

- **Base URL:** `https://zernio.com/api/v1`. Overridable via `ZERNIO_BASE_URL` (must be HTTPS).
- **Auth:** Bearer API key from [zernio.com/dashboard/api-keys](https://zernio.com/dashboard/api-keys). Format `sk_` + 64 hex.
- **Provisioning:**
  1. Sign in at [zernio.com](https://zernio.com).
  2. **Dashboard → API Keys → Create API Key**. Copy immediately (shown once).
  3. Paste into `.env`: `ZERNIO_API_KEY=sk_...`.
- **Verify access:**
  ```bash
  set -a; source .env; set +a
  curl -sS -H "Authorization: Bearer $ZERNIO_API_KEY" https://zernio.com/api/v1/accounts | jq
  ```
  Or run the integration tests: `npm run test:int`.
- **Rotation:** create a new key, replace value in `.env`, restart the MCP host. Old keys can be revoked from the dashboard.

## LinkedIn account on Zernio

- A LinkedIn account must be connected on the Zernio side (OAuth) **before** anything in this MCP works.
- Connect at [zernio.com](https://zernio.com) → Accounts → Add → LinkedIn.
- For multi-organization (company page) posting, ensure your LinkedIn user is an **Administrator** or **Direct Sponsored Content Poster** on the page. (Multi-org tool support is roadmap.)
- Confirm visibility via `zernio.accounts.list` (MCP) or `GET /v1/accounts` (curl).

## Cursor / Claude Desktop (host)

- **Cursor**: `.cursor/mcp.json` in this repo wires the server in. See repo `README.md`.
- **Claude Desktop**: add a `mcpServers.zernio` entry with `command: "node"`, `args: ["<repo>/dist/index.js"]`, `env.ZERNIO_API_KEY`.

## MCP TypeScript SDK

- Package: `@modelcontextprotocol/sdk` (stable channel).
- Auto-installed via `npm install`. No external service or auth required.

## Required environment variables

| Var | Required | Default | Notes |
|---|---|---|---|
| `ZERNIO_API_KEY` | yes | — | Validated at boot. |
| `ZERNIO_BASE_URL` | no | `https://zernio.com/api/v1` | HTTPS only. |
| `ZERNIO_RUN_INT` | no | unset | Set to `1` to enable live integration tests. |

> Never commit `.env`. It is gitignored. Only `env.sample` is checked in (placeholder).
