import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { describe, expect, it, vi } from "vitest";
import { buildServer } from "./server.js";

function jsonRes(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const fakeKey = "sk_" + "a".repeat(64);

async function makePair(fetchMock: ReturnType<typeof vi.fn>): Promise<{ client: Client; close: () => Promise<void> }> {
  const { server } = buildServer({
    config: { apiKey: fakeKey, baseUrl: "https://zernio.com/api/v1" },
    fetchImpl: fetchMock as unknown as typeof fetch,
  });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  const client = new Client({ name: "test-client", version: "0.0.0" });
  await client.connect(clientTransport);
  return {
    client,
    close: async () => {
      await client.close();
      await server.close();
    },
  };
}

describe("MCP server (in-process)", () => {
  it("exposes the expected tool surface", async () => {
    const fetchMock = vi.fn();
    const { client, close } = await makePair(fetchMock);
    try {
      const { tools } = await client.listTools();
      const names = tools.map((t) => t.name).sort();
      expect(names).toEqual(
        [
          "zernio_accounts_list",
          "zernio_linkedin_post",
          "zernio_media_upload_local",
          "zernio_posts_get",
        ].sort()
      );
    } finally {
      await close();
    }
  });

  it("round-trips zernio_accounts_list and returns LinkedIn account in structuredContent", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      jsonRes({
        accounts: [
          {
            _id: "acc_linkedin",
            platform: "linkedin",
            displayName: "Tester",
            enabled: true,
            isActive: true,
          },
        ],
        hasAnalyticsAccess: true,
      })
    );
    const { client, close } = await makePair(fetchMock);
    try {
      const res = await client.callTool({
        name: "zernio_accounts_list",
        arguments: { platform: "linkedin" },
      });
      expect(res.isError).toBeFalsy();
      const s = res.structuredContent as { count: number; accounts: Array<{ accountId: string }> };
      expect(s.count).toBe(1);
      expect(s.accounts[0]!.accountId).toBe("acc_linkedin");
    } finally {
      await close();
    }
  });

  it("validates tool input (rejects bogus mediaItem url) before hitting the API", async () => {
    const fetchMock = vi.fn();
    const { client, close } = await makePair(fetchMock);
    try {
      const res = await client.callTool({
        name: "zernio_linkedin_post",
        arguments: {
          accountId: "acc1",
          content: "x",
          mediaItems: [{ url: "not-a-url", type: "image" }],
        },
      });
      expect(res.isError).toBe(true);
      const content = res.content as Array<{ type: string; text: string }>;
      expect(content[0]!.text).toMatch(/Invalid url|invalid_string/i);
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      await close();
    }
  });
});
