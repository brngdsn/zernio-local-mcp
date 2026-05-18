import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ZernioClient } from "../zernio/client.js";
import { runMediaUploadLocal } from "./media-upload-local.js";

function jsonRes(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("runMediaUploadLocal", () => {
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

  it("detects PDF MIME and reports type='document'", async () => {
    const dir = await mkdtemp(join(tmpdir(), "zernio-mcp-"));
    const path = join(dir, "report.pdf");
    await writeFile(path, "%PDF-1.4 test\n");

    fetchMock
      .mockResolvedValueOnce(
        jsonRes({
          uploadUrl: "https://storage.example.com/u?sig=abc",
          publicUrl: "https://media.zernio.com/temp/report.pdf",
          key: "temp/report.pdf",
          expiresIn: 3600,
        })
      )
      .mockResolvedValueOnce(new Response("", { status: 200 }));

    const res = await runMediaUploadLocal(client, { path });
    expect(res.isError).toBeFalsy();
    expect(res.structuredContent).toMatchObject({
      type: "document",
      contentType: "application/pdf",
      filename: "report.pdf",
      publicUrl: "https://media.zernio.com/temp/report.pdf",
    });

    const presignCall = fetchMock.mock.calls[0]!;
    expect(presignCall[0]).toBe("https://zernio.com/api/v1/media/presign");
    expect(JSON.parse(presignCall[1]!.body as string)).toEqual({
      filename: "report.pdf",
      contentType: "application/pdf",
    });

    const putCall = fetchMock.mock.calls[1]!;
    expect(putCall[0]).toBe("https://storage.example.com/u?sig=abc");
    expect(putCall[1]!.method).toBe("PUT");
    const putHeaders = putCall[1]!.headers as Record<string, string>;
    expect(putHeaders["Content-Type"]).toBe("application/pdf");
    expect(putHeaders.Authorization).toBeUndefined();
  });

  it("detects image MIME for .jpg and reports type='image'", async () => {
    const dir = await mkdtemp(join(tmpdir(), "zernio-mcp-"));
    const path = join(dir, "photo.jpg");
    await writeFile(path, Buffer.from([0xff, 0xd8, 0xff]));

    fetchMock
      .mockResolvedValueOnce(
        jsonRes({
          uploadUrl: "https://storage.example.com/u",
          publicUrl: "https://media.zernio.com/temp/photo.jpg",
        })
      )
      .mockResolvedValueOnce(new Response("", { status: 200 }));

    const res = await runMediaUploadLocal(client, { path });
    expect(res.isError).toBeFalsy();
    expect(res.structuredContent).toMatchObject({
      type: "image",
      contentType: "image/jpeg",
    });
  });

  it("detects video MIME for .mp4 and reports type='video'", async () => {
    const dir = await mkdtemp(join(tmpdir(), "zernio-mcp-"));
    const path = join(dir, "clip.mp4");
    await writeFile(path, Buffer.from([0, 0, 0, 0]));

    fetchMock
      .mockResolvedValueOnce(
        jsonRes({
          uploadUrl: "https://storage.example.com/u",
          publicUrl: "https://media.zernio.com/temp/clip.mp4",
        })
      )
      .mockResolvedValueOnce(new Response("", { status: 200 }));

    const res = await runMediaUploadLocal(client, { path });
    expect(res.isError).toBeFalsy();
    expect(res.structuredContent).toMatchObject({
      type: "video",
      contentType: "video/mp4",
    });
  });

  it("returns an error for unsupported extensions", async () => {
    const dir = await mkdtemp(join(tmpdir(), "zernio-mcp-"));
    const path = join(dir, "thing.xyz");
    await writeFile(path, "hello");

    const res = await runMediaUploadLocal(client, { path });
    expect(res.isError).toBe(true);
    expect(res.content[0]!.text).toMatch(/Unsupported file extension/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns an error when the file does not exist", async () => {
    const res = await runMediaUploadLocal(client, {
      path: "/tmp/zernio-mcp-definitely-not-here.pdf",
    });
    expect(res.isError).toBe(true);
    expect(res.content[0]!.text).toMatch(/Cannot stat file/);
  });
});
