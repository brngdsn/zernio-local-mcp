# Infrastructure & Assets Register

| Name/ID            | Type        | Purpose                                                | Location/Path                                | Lifecycle  | Owner | Date       | Notes |
|--------------------|-------------|--------------------------------------------------------|----------------------------------------------|------------|-------|------------|-------|
| `zernio-mcp` bin   | local proc  | Local stdio MCP server                                 | `./dist/index.js` (built from `./src`)       | persistent | braun | 2026-05-17 | Spawned by MCP host. No port. `npm run build` to rebuild. |
| `ZERNIO_API_KEY`   | secret      | Auth to Zernio REST API                                | `./.env` (gitignored)                        | persistent | braun | 2026-05-17 | Rotate via Zernio dashboard. Format `sk_` + 64 hex. |
| Zernio account     | external    | API tenant + connected LinkedIn account                | zernio.com                                   | persistent | braun | 2026-05-17 | `accountId=6a0a55c25e333c05298b8d2b` for personal LinkedIn (Braun Goodson). |
| Cursor MCP config  | config      | Wire server into Cursor                                | `./.cursor/mcp.json`                         | persistent | braun | 2026-05-17 | Uses `${env:ZERNIO_API_KEY}`. |
| Vitest dual config | config      | Default + integration test configs                     | `./vitest.config.ts`, `./vitest.int.config.ts` | persistent | braun | 2026-05-17 | Int tests gated by `ZERNIO_RUN_INT=1`. |

## Resetting

- Wipe build: `rm -rf dist node_modules && npm install && npm run build`.
- Re-verify Zernio creds: `npm run test:int`.

## Cost / TTL

- Zernio plan billing is the only cost. This server itself runs locally, free.
- Presigned uploads land in Zernio's storage; lifecycle is governed by Zernio (see their docs).
