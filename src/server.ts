import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { ZernioClient } from "./zernio/client.js";
import type { ZernioConfig } from "./config.js";
import {
  accountsListMeta,
  runAccountsList,
  type AccountsListInput,
} from "./tools/accounts-list.js";
import {
  mediaUploadLocalMeta,
  runMediaUploadLocal,
  type MediaUploadLocalInput,
} from "./tools/media-upload-local.js";
import {
  linkedinPostMeta,
  runLinkedinPost,
  type LinkedInPostInput,
} from "./tools/linkedin-post.js";
import { postsGetMeta, runPostsGet, type PostsGetInput } from "./tools/posts-get.js";

export interface BuildServerOptions {
  config: ZernioConfig;
  fetchImpl?: typeof fetch;
}

export function buildServer(opts: BuildServerOptions): {
  server: McpServer;
  client: ZernioClient;
} {
  const client = new ZernioClient({
    apiKey: opts.config.apiKey,
    baseUrl: opts.config.baseUrl,
    fetchImpl: opts.fetchImpl,
  });
  const server = new McpServer(
    { name: "zernio-mcp", version: "0.1.0" },
    {
      instructions:
        "Local MCP server wrapping the Zernio API. Start with zernio.accounts.list to discover account ids. To attach local files (images, videos, PDFs) to a LinkedIn post, first call zernio.media.upload_local and pass the returned publicUrl into zernio.linkedin.post's mediaItems.",
    }
  );

  server.registerTool(
    accountsListMeta.name,
    {
      title: accountsListMeta.title,
      description: accountsListMeta.description,
      inputSchema: accountsListMeta.inputShape,
    },
    (args: AccountsListInput) => runAccountsList(client, args)
  );

  server.registerTool(
    mediaUploadLocalMeta.name,
    {
      title: mediaUploadLocalMeta.title,
      description: mediaUploadLocalMeta.description,
      inputSchema: mediaUploadLocalMeta.inputShape,
    },
    (args: MediaUploadLocalInput) => runMediaUploadLocal(client, args)
  );

  server.registerTool(
    linkedinPostMeta.name,
    {
      title: linkedinPostMeta.title,
      description: linkedinPostMeta.description,
      inputSchema: linkedinPostMeta.inputShape,
    },
    (args: LinkedInPostInput) => runLinkedinPost(client, args)
  );

  server.registerTool(
    postsGetMeta.name,
    {
      title: postsGetMeta.title,
      description: postsGetMeta.description,
      inputSchema: postsGetMeta.inputShape,
    },
    (args: PostsGetInput) => runPostsGet(client, args)
  );

  return { server, client };
}
