import { beforeEach, describe, expect, it, vi } from "vitest";
import { ZernioClient } from "../zernio/client.js";
import { runLinkedinPost } from "./linkedin-post.js";

function makeRes(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("runLinkedinPost", () => {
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

  it("defaults to publishNow when scheduledAt is omitted", async () => {
    fetchMock.mockResolvedValueOnce(makeRes({ post: { _id: "p1", status: "publishing" } }));
    const res = await runLinkedinPost(client, {
      accountId: "acc1",
      content: "hello",
    });
    expect(res.isError).toBeFalsy();
    const sentBody = JSON.parse(fetchMock.mock.calls[0]![1]!.body as string);
    expect(sentBody.publishNow).toBe(true);
    expect(sentBody.scheduledAt).toBeUndefined();
    expect(sentBody.platforms).toEqual([{ platform: "linkedin", accountId: "acc1" }]);
  });

  it("sends scheduledAt when provided and does not set publishNow", async () => {
    fetchMock.mockResolvedValueOnce(makeRes({ post: { _id: "p2", status: "scheduled" } }));
    const res = await runLinkedinPost(client, {
      accountId: "acc1",
      content: "later",
      scheduledAt: "2027-01-01T09:00:00Z",
    });
    expect(res.isError).toBeFalsy();
    const sentBody = JSON.parse(fetchMock.mock.calls[0]![1]!.body as string);
    expect(sentBody.scheduledAt).toBe("2027-01-01T09:00:00Z");
    expect(sentBody.publishNow).toBeUndefined();
  });

  it("rejects publishNow=true + scheduledAt", async () => {
    const res = await runLinkedinPost(client, {
      accountId: "acc1",
      content: "x",
      publishNow: true,
      scheduledAt: "2027-01-01T09:00:00Z",
    });
    expect(res.isError).toBe(true);
    expect(res.content[0]!.text).toMatch(/either publishNow=true or scheduledAt/);
  });

  it("requires either content or media", async () => {
    const res = await runLinkedinPost(client, { accountId: "acc1" });
    expect(res.isError).toBe(true);
    expect(res.content[0]!.text).toMatch(/Provide 'content', 'mediaItems', or both/);
  });

  it("rejects mixed media kinds", async () => {
    const res = await runLinkedinPost(client, {
      accountId: "acc1",
      content: "x",
      mediaItems: [
        { url: "https://x/a.jpg", type: "image" },
        { url: "https://x/v.mp4", type: "video" },
      ],
    });
    expect(res.isError).toBe(true);
    expect(res.content[0]!.text).toMatch(/mixing media kinds/);
  });

  it("rejects more than 1 video", async () => {
    const res = await runLinkedinPost(client, {
      accountId: "acc1",
      content: "x",
      mediaItems: [
        { url: "https://x/v1.mp4", type: "video" },
        { url: "https://x/v2.mp4", type: "video" },
      ],
    });
    expect(res.isError).toBe(true);
    expect(res.content[0]!.text).toMatch(/at most 1 video/);
  });

  it("rejects more than 1 document", async () => {
    const res = await runLinkedinPost(client, {
      accountId: "acc1",
      content: "x",
      mediaItems: [
        { url: "https://x/d1.pdf", type: "document" },
        { url: "https://x/d2.pdf", type: "document" },
      ],
    });
    expect(res.isError).toBe(true);
    expect(res.content[0]!.text).toMatch(/at most 1 document/);
  });

  it("accepts up to 20 images", async () => {
    fetchMock.mockResolvedValueOnce(makeRes({ post: { _id: "p3" } }));
    const mediaItems = Array.from({ length: 20 }, (_, i) => ({
      url: `https://x/${i}.jpg`,
      type: "image" as const,
    }));
    const res = await runLinkedinPost(client, {
      accountId: "acc1",
      content: "carousel",
      mediaItems,
    });
    expect(res.isError).toBeFalsy();
  });

  it("attaches firstComment and disableLinkPreview into platformSpecificData", async () => {
    fetchMock.mockResolvedValueOnce(makeRes({ post: { _id: "p4" } }));
    await runLinkedinPost(client, {
      accountId: "acc1",
      content: "with link",
      firstComment: "https://example.com",
      disableLinkPreview: true,
    });
    const sentBody = JSON.parse(fetchMock.mock.calls[0]![1]!.body as string);
    expect(sentBody.platforms[0].platformSpecificData).toEqual({
      firstComment: "https://example.com",
      disableLinkPreview: true,
    });
  });

  it("surfaces Zernio 422 duplicate-content error verbatim", async () => {
    fetchMock.mockResolvedValueOnce(
      makeRes({ error: "Duplicate content", code: "DUPLICATE_POST" }, 422)
    );
    const res = await runLinkedinPost(client, {
      accountId: "acc1",
      content: "x",
      publishNow: true,
    });
    expect(res.isError).toBe(true);
    expect(res.structuredContent?.status).toBe(422);
    expect((res.structuredContent as { payload: { code: string } }).payload.code).toBe(
      "DUPLICATE_POST"
    );
  });

  it("supports PDF document posts (LinkedIn-only feature)", async () => {
    fetchMock.mockResolvedValueOnce(makeRes({ post: { _id: "p5" } }));
    const res = await runLinkedinPost(client, {
      accountId: "acc1",
      content: "Here's our latest whitepaper.",
      mediaItems: [{ url: "https://media.zernio.com/x.pdf", type: "document" }],
    });
    expect(res.isError).toBeFalsy();
    const sentBody = JSON.parse(fetchMock.mock.calls[0]![1]!.body as string);
    expect(sentBody.mediaItems).toEqual([
      { url: "https://media.zernio.com/x.pdf", type: "document" },
    ]);
  });

  it("forwards documentTitle as platformSpecificData on a single-document post", async () => {
    fetchMock.mockResolvedValueOnce(makeRes({ post: { _id: "p6" } }));
    const res = await runLinkedinPost(client, {
      accountId: "acc1",
      content: "Swipe through →",
      mediaItems: [{ url: "https://media.zernio.com/carousel.pdf", type: "document" }],
      documentTitle: "5 Lessons From Q1",
    });
    expect(res.isError).toBeFalsy();
    const sentBody = JSON.parse(fetchMock.mock.calls[0]![1]!.body as string);
    expect(sentBody.platforms[0].platformSpecificData).toEqual({
      documentTitle: "5 Lessons From Q1",
    });
  });

  it("rejects documentTitle on an image post", async () => {
    const res = await runLinkedinPost(client, {
      accountId: "acc1",
      content: "x",
      mediaItems: [{ url: "https://x/a.jpg", type: "image" }],
      documentTitle: "Should fail",
    });
    expect(res.isError).toBe(true);
    expect(res.content[0]!.text).toMatch(/documentTitle is only valid on document/);
  });

  it("rejects documentTitle on a text-only post", async () => {
    const res = await runLinkedinPost(client, {
      accountId: "acc1",
      content: "just text",
      documentTitle: "no doc here",
    });
    expect(res.isError).toBe(true);
    expect(res.content[0]!.text).toMatch(/documentTitle is only valid on document/);
  });

  it("merges documentTitle with firstComment + disableLinkPreview on a document post", async () => {
    fetchMock.mockResolvedValueOnce(makeRes({ post: { _id: "p7" } }));
    await runLinkedinPost(client, {
      accountId: "acc1",
      content: "Swipe through →",
      mediaItems: [{ url: "https://media.zernio.com/carousel.pdf", type: "document" }],
      documentTitle: "5 Lessons From Q1",
      firstComment: "Full deck: https://example.com/q1",
      disableLinkPreview: true,
    });
    const sentBody = JSON.parse(fetchMock.mock.calls[0]![1]!.body as string);
    expect(sentBody.platforms[0].platformSpecificData).toEqual({
      documentTitle: "5 Lessons From Q1",
      firstComment: "Full deck: https://example.com/q1",
      disableLinkPreview: true,
    });
  });
});
