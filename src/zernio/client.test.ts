import { beforeEach, describe, expect, it, vi } from "vitest";
import { ZernioClient } from "./client.js";
import { ZernioApiError } from "./errors.js";

function makeResponse(body: unknown, init: ResponseInit = { status: 200 }): Response {
  return new Response(typeof body === "string" ? body : JSON.stringify(body), {
    ...init,
    headers: { "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
}

describe("ZernioClient", () => {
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

  it("sends Bearer auth, x-request-id, and JSON body on POST", async () => {
    fetchMock.mockResolvedValueOnce(makeResponse({ ok: true }));
    await client.presignUpload({ filename: "x.pdf", contentType: "application/pdf" });

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("https://zernio.com/api/v1/media/presign");
    expect(init?.method).toBe("POST");
    const headers = init?.headers as Record<string, string>;
    expect(headers.Authorization).toBe(`Bearer sk_${"a".repeat(64)}`);
    expect(headers["Content-Type"]).toBe("application/json");
    expect(headers["x-request-id"]).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
    );
    expect(JSON.parse(init?.body as string)).toEqual({
      filename: "x.pdf",
      contentType: "application/pdf",
    });
  });

  it("does not send Content-Type on GET and applies query params", async () => {
    fetchMock.mockResolvedValueOnce(makeResponse({ accounts: [], hasAnalyticsAccess: true }));
    await client.listAccounts();

    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe("https://zernio.com/api/v1/accounts");
    expect(init?.method).toBe("GET");
    const headers = init?.headers as Record<string, string>;
    expect(headers["Content-Type"]).toBeUndefined();
    expect(headers.Authorization).toMatch(/^Bearer sk_/);
  });

  it("filters accounts by platform client-side", async () => {
    fetchMock.mockResolvedValueOnce(
      makeResponse({
        accounts: [
          { _id: "a", platform: "linkedin" },
          { _id: "b", platform: "twitter" },
        ],
        hasAnalyticsAccess: false,
      })
    );
    const res = await client.listAccounts({ platform: "linkedin" });
    expect(res.accounts).toEqual([{ _id: "a", platform: "linkedin" }]);
  });

  it("throws ZernioApiError on non-2xx with parsed payload", async () => {
    fetchMock.mockResolvedValueOnce(
      makeResponse({ error: "Missing required fields: filename and contentType" }, { status: 400 })
    );
    await expect(
      client.presignUpload({ filename: "", contentType: "" })
    ).rejects.toMatchObject({
      name: "ZernioApiError",
      status: 400,
      method: "POST",
      endpoint: "/media/presign",
    });
  });

  it("ZernioApiError preserves payload and exposes request id", async () => {
    fetchMock.mockResolvedValueOnce(makeResponse({ error: "boom", code: "X" }, { status: 422 }));
    try {
      await client.createPost({ platforms: [{ platform: "linkedin", accountId: "x" }] });
      throw new Error("should have thrown");
    } catch (e) {
      expect(e).toBeInstanceOf(ZernioApiError);
      const err = e as ZernioApiError;
      expect(err.status).toBe(422);
      expect(err.payload.code).toBe("X");
      expect(err.requestId).toMatch(/^[0-9a-f-]{36}$/);
    }
  });

  it("PUTs to a presigned URL without Authorization header", async () => {
    fetchMock.mockResolvedValueOnce(new Response("", { status: 200 }));
    await client.putToPresigned({
      uploadUrl: "https://storage.example.com/u?sig=abc",
      contentType: "image/png",
      body: new Uint8Array([1, 2, 3]),
    });
    const [, init] = fetchMock.mock.calls[0]!;
    const headers = init?.headers as Record<string, string>;
    expect(init?.method).toBe("PUT");
    expect(headers.Authorization).toBeUndefined();
    expect(headers["Content-Type"]).toBe("image/png");
  });

  it("propagates failed presigned PUT as Error with status", async () => {
    fetchMock.mockResolvedValueOnce(new Response("denied", { status: 403 }));
    await expect(
      client.putToPresigned({
        uploadUrl: "https://storage.example.com/u",
        contentType: "image/png",
        body: new Uint8Array([1]),
      })
    ).rejects.toThrow(/HTTP 403/);
  });
});
