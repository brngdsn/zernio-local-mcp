#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { loadConfig } from "./config.js";
import { buildServer } from "./server.js";

async function main(): Promise<void> {
  const config = loadConfig();
  const { server } = buildServer({ config });
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("[zernio-mcp] listening on stdio");

  const shutdown = async (signal: string): Promise<void> => {
    console.error(`[zernio-mcp] received ${signal}, shutting down`);
    try {
      await server.close();
    } finally {
      process.exit(0);
    }
  };
  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

main().catch((err) => {
  console.error("[zernio-mcp] fatal:", err instanceof Error ? err.message : err);
  process.exit(1);
});
