# File Structure

```
.
├── .cursor/
│   ├── commands/                 # vibe-* slash command definitions
│   └── mcp.json                  # wires zernio-mcp into Cursor
├── .nvmrc                        # Node v22.14.0
├── .vibemd/                      # project knowledge base (this folder)
│   ├── ARCHITECTURE.md
│   ├── DATA_MODEL.md
│   ├── FILE_STRUCTURE.md
│   ├── INFRASTRUCTURE.md
│   ├── INTEGRATIONS.md
│   ├── LESSONS_LEARNED.md
│   ├── NETWORK.md
│   ├── PRD.md
│   ├── RULES.md
│   ├── SECURITY.md
│   └── TECH_STACK.md
├── env.sample                    # placeholder ZERNIO_API_KEY (committed)
├── package.json                  # @brnbco/zernio-mcp
├── tsconfig.json                 # strict TS, NodeNext ESM
├── vitest.config.ts              # default test runner (unit + e2e)
├── vitest.int.config.ts          # gated live integration runner
├── README.md
└── src/
    ├── index.ts                  # entrypoint: stdio transport + graceful shutdown
    ├── server.ts                 # buildServer() factory; tool registration
    ├── config.ts                 # env loading + validation
    ├── config.test.ts
    ├── server.e2e.test.ts        # in-process MCP client roundtrip
    ├── tools/
    │   ├── accounts-list.ts
    │   ├── accounts-list.test.ts
    │   ├── linkedin-post.ts
    │   ├── linkedin-post.test.ts
    │   ├── media-upload-local.ts
    │   ├── media-upload-local.test.ts
    │   ├── posts-get.ts
    │   └── result.ts             # shared ok()/fail() helpers
    └── zernio/
        ├── client.ts             # ZernioClient (HTTP, Bearer, idempotency)
        ├── client.test.ts
        ├── client.int.test.ts    # gated live tests against zernio.com
        ├── errors.ts             # ZernioApiError
        ├── media.ts              # local-file resolution + MIME detection
        └── types.ts              # domain types
```

## Convention

- `*.test.ts` — unit, runs in default `npm test`.
- `*.e2e.test.ts` — in-process MCP server↔client roundtrip, runs in default `npm test`.
- `*.int.test.ts` — live network against `zernio.com`, gated by `ZERNIO_RUN_INT=1`, run via `npm run test:int`.
