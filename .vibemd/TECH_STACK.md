# Tech Stack

| Layer | Choice | Version | Why |
|---|---|---|---|
| Runtime | Node.js | `>= 22.0.0` (pinned `22.14.0` in `.nvmrc`) | Native `fetch`, native `crypto.randomUUID()`, no polyfill needs. |
| Language | TypeScript | `^5.7.0` | Strict mode + zod inference for tool schemas. |
| MCP SDK | `@modelcontextprotocol/sdk` | `^1.29.0` (stable) | Official TS SDK; `McpServer` + `StdioServerTransport`. Alpha `@modelcontextprotocol/server` deliberately avoided. |
| Schemas | `zod` | `^3.23.8` | Tool input validation; type inference. |
| Env loader | `dotenv` | `^16.4.5` | `.env` ergonomics; never logs values. |
| Dev runner | `tsx` | `^4.19.2` | `npm run dev` without a build step. |
| Tests | `vitest` | `^4.0.0` | Bumped from 2.x to clear esbuild advisory. |
| Module system | ESM (`"type": "module"`) | — | Required by MCP SDK; matches modern Node. |
| HTTP client | Native `fetch` | built-in | One less dep; injectable for tests. |

## Conventions

- **Strict TS** (`strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`).
- **Path style:** `src/**/*.ts` with `.js` extensions in imports (NodeNext ESM).
- **Test files:** colocated next to source as `*.test.ts` (unit), `*.e2e.test.ts` (in-process MCP roundtrip), `*.int.test.ts` (live API, gated by `ZERNIO_RUN_INT=1`).
