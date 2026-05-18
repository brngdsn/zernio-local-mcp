# zernio-mcp

A local [Model Context Protocol](https://modelcontextprotocol.io) server that wraps the
[Zernio](https://zernio.com) API so AI assistants (Cursor, Claude Desktop, etc.) can post
to social platforms via tool calls.

**MVP scope:** LinkedIn only — text, images (≤ 20), one video, one PDF document.
Extension-ready for Twitter/X, Instagram, TikTok, and multi-organization LinkedIn pages.

## Tools

| Tool | Description |
|---|---|
| `zernio.accounts.list` | List connected Zernio accounts (optional `platform` filter). |
| `zernio.media.upload_local` | Upload a local file (JPG/PNG/GIF/WebP/MP4/MOV/WebM/AVI/PDF) and get a public URL. |
| `zernio.linkedin.post` | Create or schedule a LinkedIn post. Supports media, `firstComment`, `disableLinkPreview`. |
| `zernio.posts.get` | Fetch a post by id. |

## Prerequisites

- Node.js `>= 22.0.0` (see `.nvmrc`).
- A Zernio API key (`sk_...`) from [zernio.com/dashboard/api-keys](https://zernio.com/dashboard/api-keys).
- At least one LinkedIn account connected on Zernio.

## Setup

```bash
nvm use                     # or use Node 22+
npm install
npm run init:env            # cp env.sample .env
# Edit .env and paste your sk_... API key
npm run build
```

Verify connectivity:

```bash
npm run test:int            # live GET /accounts + POST /media/presign + PUT
```

## Use with Cursor

`.cursor/mcp.json` is already wired up:

```json
{
  "mcpServers": {
    "zernio": {
      "command": "node",
      "args": ["${workspaceFolder}/dist/index.js"],
      "env": { "ZERNIO_API_KEY": "${env:ZERNIO_API_KEY}" }
    }
  }
}
```

Make sure `ZERNIO_API_KEY` is exported in your shell (or replace the env interpolation with the literal key in the JSON — `.cursor/mcp.json` is project-local and Cursor reloads it automatically).

## Use with Claude Desktop

Add to your `claude_desktop_config.json` (macOS: `~/Library/Application Support/Claude/`):

```json
{
  "mcpServers": {
    "zernio": {
      "command": "node",
      "args": ["/absolute/path/to/lab--zernio-mcp/dist/index.js"],
      "env": { "ZERNIO_API_KEY": "sk_..." }
    }
  }
}
```

## Scripts

| Script | Purpose |
|---|---|
| `npm run build` | Compile TypeScript → `dist/`. |
| `npm run dev` | Run directly via `tsx` (no build). |
| `npm start` | Run the compiled server (`dist/index.js`). |
| `npm test` | Unit + in-process MCP e2e tests (fast, offline). |
| `npm run test:int` | Live integration tests (hits `zernio.com`). Requires `ZERNIO_API_KEY`. |
| `npm run typecheck` | `tsc --noEmit`. |

## Example tool flow (LinkedIn PDF post)

1. `zernio.accounts.list { platform: "linkedin" }` → grab `accountId`.
2. `zernio.media.upload_local { path: "/Users/me/whitepaper.pdf" }` → get `publicUrl`.
3. `zernio.linkedin.post`
   ```json
   {
     "accountId": "...",
     "content": "Sharing our latest whitepaper.",
     "mediaItems": [{ "url": "<publicUrl from step 2>", "type": "document" }],
     "scheduledAt": "2026-06-01T13:00:00Z"
   }
   ```
4. `zernio.posts.get { postId: "..." }` → check status.

## Project docs

See `.vibemd/`:

- `PRD.md` — scope + roadmap
- `ARCHITECTURE.md` — component layout
- `NETWORK.md` — wire-level details
- `DATA_MODEL.md` — Zernio entities
- `INTEGRATIONS.md` — external services
- `SECURITY.md` — auth, secrets, threat model
- `INFRASTRUCTURE.md` — assets register
- `FILE_STRUCTURE.md` — repo layout
