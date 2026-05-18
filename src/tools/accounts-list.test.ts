import { beforeEach, describe, expect, it, vi } from "vitest";
import { ZernioClient } from "../zernio/client.js";
import { runAccountsList } from "./accounts-list.js";

function jsonRes(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("runAccountsList", () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let client: ZernioClient;

  beforeEach(() => {
    fetchMock = vi.fn();
    client = new ZernioClient({
      apiKey: "sk_" + "a".repeat(64),
      baseUrl: "https://zernio.com/api/v1",
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
  });

  it("returns mapped, filtered account list", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonRes({
        accounts: [
          { _id: "1", platform: "linkedin", displayName: "Me", enabled: true, isActive: true },
          { _id: "2", platform: "twitter", displayName: "Me2", enabled: true, isActive: true },
        ],
        hasAnalyticsAccess: true,
      })
    );
    const res = await runAccountsList(client, { platform: "linkedin" });
    expect(res.isError).toBeFalsy();
    expect(res.structuredContent).toMatchObject({
      count: 1,
      accounts: [
        {
          accountId: "1",
          platform: "linkedin",
          displayName: "Me",
        },
      ],
    });
  });

  it("surfaces 401 as a tool error with payload", async () => {
    fetchMock.mockResolvedValueOnce(jsonRes({ error: "Unauthorized" }, 401));
    const res = await runAccountsList(client, {});
    expect(res.isError).toBe(true);
    expect((res.structuredContent as { status: number }).status).toBe(401);
  });
});
