/**
 * Live integration tests against zernio.com.
 *
 * These are excluded from the default `npm test` run. Execute with:
 *   ZERNIO_RUN_INT=1 npm run test:int
 *
 * Requires a valid ZERNIO_API_KEY in the environment (loaded from .env via dotenv).
 *
 * Coverage:
 *  - GET /accounts returns at least one account.
 *  - POST /media/presign issues a signed URL we can PUT to (real round-trip with a tiny fake PDF).
 *
 * Intentionally does NOT call POST /posts, to avoid side effects on the user's social accounts.
 */
import { describe, expect, it } from "vitest";
import { loadConfig } from "../config.js";
import { ZernioClient } from "./client.js";

const RUN = process.env.ZERNIO_RUN_INT === "1";

describe.skipIf(!RUN)("ZernioClient (live)", () => {
  it("lists at least one account", async () => {
    const cfg = loadConfig();
    const client = new ZernioClient(cfg);
    const res = await client.listAccounts();
    expect(res.accounts.length).toBeGreaterThan(0);
  });

  it("presigns + PUTs a tiny PDF and returns a public URL", async () => {
    const cfg = loadConfig();
    const client = new ZernioClient(cfg);
    const presign = await client.presignUpload({
      filename: `zernio-mcp-probe-${Date.now()}.pdf`,
      contentType: "application/pdf",
    });
    expect(presign.uploadUrl).toMatch(/^https:\/\//);
    expect(presign.publicUrl).toMatch(/^https:\/\//);

    const body = Buffer.from("%PDF-1.4\n%fake test PDF\n%%EOF\n");
    await client.putToPresigned({
      uploadUrl: presign.uploadUrl,
      contentType: "application/pdf",
      body,
    });
    // No throw = success. We don't try to GET the publicUrl: it's served by a CDN with
    // its own propagation timing and is not part of this contract.
  }, 30_000);
});
