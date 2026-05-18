import { z } from "zod";
import type { ZernioClient } from "../zernio/client.js";
import { fail, ok, type ToolResultJson } from "./result.js";

export const postsGetInputShape = {
  postId: z.string().min(1).describe("Zernio post id (returned by zernio.linkedin.post)."),
};

const postsGetInput = z.object(postsGetInputShape);
export type PostsGetInput = z.infer<typeof postsGetInput>;

export async function runPostsGet(
  client: ZernioClient,
  args: PostsGetInput
): Promise<ToolResultJson> {
  try {
    const res = await client.getPost(args.postId);
    const p = res.post;
    const summary = [
      `Post ${p._id}`,
      `status: ${p.status ?? "?"}`,
      p.scheduledAt ? `scheduledAt: ${p.scheduledAt}` : undefined,
      p.publishedAt ? `publishedAt: ${p.publishedAt}` : undefined,
      p.platformPostUrl ? `url: ${p.platformPostUrl}` : undefined,
    ]
      .filter(Boolean)
      .join("\n");
    return ok(res, summary);
  } catch (err) {
    return fail(err);
  }
}

export const postsGetMeta = {
  name: "zernio.posts.get",
  title: "Get Post by ID",
  description: "Fetch a Zernio post by id to check status, scheduling, or platform URL.",
  inputShape: postsGetInputShape,
};
