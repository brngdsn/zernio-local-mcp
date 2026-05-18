# Lessons Learned

### [2026-05-17] Zernio `/v1/media/presign` field names disagree with public docs
**Context:** Building `zernio.media.upload_local` to support PDF / image / video uploads from a local path.
**Symptoms:** `POST /v1/media/presign` with the body shape documented in the Zernio MCP skill file (`{ fileName, fileType }`) returned `HTTP 400 — Missing required fields: filename and contentType`.
**Root Cause:** The public docs/skill file use `fileName` / `fileType`; the live API actually requires `filename` / `contentType` (and returns `expiresIn: number`, not `expires: <ISO>`).
**Resolution:** Hit the endpoint with the API-required names; locked the corrected shape into `ZernioClient.presignUpload()` and `PresignResponse` in `types.ts`.
**Prevention:** Always probe with the real API key before coding against documented request/response shapes — especially for newer endpoints. Added `npm run test:int` to keep this enforced.
**Refs:** `src/zernio/client.ts`, `src/zernio/types.ts`, `src/zernio/client.int.test.ts`.

### [2026-05-17] MCP TS SDK published as `@modelcontextprotocol/sdk@1.x` (stable), not `@modelcontextprotocol/server@2.x` (alpha)
**Context:** Context7-fetched MCP docs showed examples importing from `@modelcontextprotocol/server`.
**Symptoms:** That package is currently `2.0.0-alpha.2` on npm. The stable channel is `@modelcontextprotocol/sdk@1.29.0`.
**Root Cause:** The SDK is in the middle of a package rename; docs got ahead of the stable release.
**Resolution:** Used the stable package; imports are `@modelcontextprotocol/sdk/server/mcp.js` and `/server/stdio.js` (NodeNext-friendly).
**Prevention:** Always `npm view <pkg> version` before pinning a version that only appears in docs.

### [2026-05-17] Vitest 4 dropped `--include`
**Context:** Wanted one CLI to switch the runner between unit-fast and live-integration suites.
**Symptoms:** `vitest run --include 'src/**/*.int.test.ts'` → `CACError: Unknown option --include`.
**Root Cause:** Vitest 4 removed the flag in favor of `--config` or positional file globs.
**Resolution:** Two configs: `vitest.config.ts` (default, excludes `*.int.test.ts`) and `vitest.int.config.ts` (only `*.int.test.ts`). `npm run test:int` uses `--config vitest.int.config.ts`.
**Prevention:** Check release notes before assuming flags carry across major versions.
