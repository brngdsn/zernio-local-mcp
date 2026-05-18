# PRD — zernio-mcp

A local Model Context Protocol (MCP) server, written in Node/TypeScript, that wraps
[Zernio](https://zernio.com)'s REST API so AI assistants (Cursor, Claude Desktop, etc.)
can post to social platforms via natural-language tool calls.

## MVP scope

- **Platforms:** LinkedIn only.
- **Content types:** Text, single image, multi-image (≤ 20), single video, single PDF document.
- **Lifecycle:** Publish now or schedule (`scheduledAt` ISO 8601).
- **Sources:** Public URLs (via Zernio's `mediaItems[]`) and local files (presign + PUT).
- **Observability:** Tool-result text summaries; full structured payloads in `structuredContent`.

## Tools

| Tool | Purpose |
|---|---|
| `zernio.accounts.list` | Discover connected accounts (optional platform filter). |
| `zernio.media.upload_local` | Upload a local file (image, video, PDF) to Zernio storage. Returns a `publicUrl`. |
| `zernio.linkedin.post` | Create or schedule a LinkedIn post. Supports `firstComment`, `disableLinkPreview`. |
| `zernio.posts.get` | Fetch a post by id to inspect status / publish state. |

## Out of scope for MVP

- Other platforms (Twitter/X, Instagram, TikTok, etc.) — extension-ready, deliberately deferred.
- Multi-organization LinkedIn pages (`organizationUrn`) — deferred.
- Analytics, inbox, broadcasts, sequences, automations, ads.
- CI/CD, IaC, Docker images.

## Roadmap

1. Twitter/X, Instagram, TikTok tools — same pattern as `linkedin.post`.
2. Multi-org LinkedIn posting (`organizationUrn` in `platformSpecificData`).
3. Cross-posting tool (one post → multiple platforms).
4. Optional analytics + inbox tools as needed.
