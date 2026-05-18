# Data Model

`zernio-mcp` is a stateless pass-through. **No local persistence.** All entities below
are Zernio's; we only consume them via the API and forward them to the MCP client.

## Entity reference

### `ZernioAccount`

A connected social account. Returned by `GET /v1/accounts`.

| Field | Type | Notes |
|---|---|---|
| `_id` | `string` | The `accountId` consumed by `POST /v1/posts`. |
| `platform` | `ZernioPlatform` | `"linkedin" \| "twitter" \| ...`. |
| `displayName` | `string?` | Human-readable account label. |
| `username` | `string?` | Platform handle when applicable. |
| `enabled` | `boolean?` | User-toggled. |
| `isActive` | `boolean?` | Zernio-side health flag. |
| `profileId` | `{ _id, name } \| string?` | Container Zernio profile. |

### `MediaItem`

| Field | Type | Notes |
|---|---|---|
| `url` | `string` (URL) | Public media URL (e.g. returned by `media.upload_local`). |
| `type` | `"image" \| "video" \| "document"` | Document = PDF (LinkedIn only). |
| `altText` | `string?` | Optional accessibility text. |

### `PlatformTarget`

| Field | Type | Notes |
|---|---|---|
| `platform` | `ZernioPlatform` | |
| `accountId` | `string` | Must match a `ZernioAccount._id`. |
| `platformSpecificData` | `Record<string, unknown>?` | Per-platform knobs: `firstComment`, `disableLinkPreview`, `organizationUrn` (future). |

### `CreatePostBody`

| Field | Type | Notes |
|---|---|---|
| `content` | `string?` | Optional iff `mediaItems` non-empty. |
| `mediaItems` | `MediaItem[]?` | LinkedIn: ≤20 images OR 1 video OR 1 PDF. No mixing. |
| `platforms` | `PlatformTarget[]` | One entry per (platform, account) target. |
| `publishNow` | `boolean?` | Mutually exclusive with `scheduledAt`. |
| `scheduledAt` | `string?` (ISO 8601) | |

### `PresignResponse`

Returned by `POST /v1/media/presign`. **Note:** Zernio's docs say `fileName`/`fileType`,
but the live API requires `filename`/`contentType`. We send the latter (proven via probe).

| Field | Type | Notes |
|---|---|---|
| `uploadUrl` | `string` (URL) | One-shot signed PUT target (Cloudflare R2). |
| `publicUrl` | `string` (URL) | Stable URL to use in `mediaItems`. |
| `key` | `string?` | Storage key. |
| `expiresIn` | `number?` | Seconds. |

### `ZernioPost`

| Field | Type | Notes |
|---|---|---|
| `_id` | `string` | The post id consumed by `GET /v1/posts/{id}`. |
| `status` | `string?` | e.g. `"publishing" \| "scheduled" \| "published" \| "failed"`. |
| `scheduledAt` / `publishedAt` | `string?` | ISO timestamps. |
| `platformPostUrl` | `string?` | URL on the destination platform. |

## Platform constraints embedded in tool validation

| Platform | Caption max | Images | Videos | Documents | Other |
|---|---:|---:|---:|---:|---|
| LinkedIn | 3,000 chars | 20 | 1 | 1 (PDF, ≤100MB, ≤300 pages) | No mixing of kinds; 422 on dup content within 24h. |
