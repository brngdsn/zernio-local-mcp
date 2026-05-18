import { z } from "zod";
import type { ZernioClient } from "../zernio/client.js";
import type { ZernioPlatform } from "../zernio/types.js";
import { fail, ok, type ToolResultJson } from "./result.js";

const PLATFORMS: [ZernioPlatform, ...ZernioPlatform[]] = [
  "linkedin",
  "twitter",
  "instagram",
  "tiktok",
  "facebook",
  "threads",
  "youtube",
  "bluesky",
  "pinterest",
  "reddit",
  "snapchat",
  "telegram",
  "googlebusiness",
];

export const accountsListInputShape = {
  platform: z
    .enum(PLATFORMS)
    .optional()
    .describe("Filter to a single platform (e.g. 'linkedin')."),
};

const accountsListInput = z.object(accountsListInputShape);

export type AccountsListInput = z.infer<typeof accountsListInput>;

export async function runAccountsList(
  client: ZernioClient,
  args: AccountsListInput
): Promise<ToolResultJson> {
  try {
    const res = await client.listAccounts(
      args.platform ? { platform: args.platform } : undefined
    );
    const summary = res.accounts
      .map((a) => `- ${a.platform} • ${a.displayName ?? a.username ?? "?"} • ${a._id}`)
      .join("\n");
    return ok(
      {
        count: res.accounts.length,
        accounts: res.accounts.map((a) => ({
          accountId: a._id,
          platform: a.platform,
          displayName: a.displayName,
          username: a.username,
          enabled: a.enabled,
          isActive: a.isActive,
        })),
      },
      res.accounts.length === 0
        ? "No accounts connected. Connect one at zernio.com first."
        : `${res.accounts.length} account(s):\n${summary}`
    );
  } catch (err) {
    return fail(err);
  }
}

export const accountsListMeta = {
  name: "zernio.accounts.list",
  title: "List Zernio Accounts",
  description:
    "List all connected social accounts visible to your Zernio API key. Optionally filter by platform.",
  inputShape: accountsListInputShape,
};
