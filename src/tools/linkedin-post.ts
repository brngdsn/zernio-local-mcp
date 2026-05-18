import { z } from "zod";
import type { ZernioClient } from "../zernio/client.js";
import type { CreatePostBody, MediaItem } from "../zernio/types.js";
import { fail, ok, type ToolResultJson } from "./result.js";

// LinkedIn caption hard limit per Zernio docs.
const LINKEDIN_MAX_CONTENT = 3000;

const mediaItemSchema = z.object({
  url: z.string().url().describe("Public URL to the media (e.g. from zernio_media_upload_local)."),
  type: z
    .enum(["image", "video", "document"])
    .describe("Media kind. LinkedIn supports up to 20 images, 1 video, or 1 PDF document per post."),
  altText: z.string().optional(),
});

export const linkedinPostInputShape = {
  accountId: z
    .string()
    .min(1)
    .describe("Zernio LinkedIn accountId (from zernio_accounts_list)."),
  content: z
    .string()
    .max(LINKEDIN_MAX_CONTENT)
    .optional()
    .describe(
      `Post caption (≤ ${LINKEDIN_MAX_CONTENT} chars). Optional only when mediaItems is non-empty.`
    ),
  mediaItems: z
    .array(mediaItemSchema)
    .max(20)
    .optional()
    .describe(
      "Optional media. Constraints: ≤20 images, OR exactly 1 video, OR exactly 1 document. Cannot mix kinds."
    ),
  scheduledAt: z
    .string()
    .datetime({ offset: true })
    .optional()
    .describe(
      "ISO 8601 datetime to schedule. Omit (or set publishNow=true) to publish immediately."
    ),
  publishNow: z
    .boolean()
    .optional()
    .describe("Publish immediately. Mutually exclusive with scheduledAt. Defaults to true if scheduledAt is omitted."),
  firstComment: z
    .string()
    .optional()
    .describe(
      "Text posted as the first comment. Use for external links to dodge LinkedIn's caption-link suppression."
    ),
  disableLinkPreview: z
    .boolean()
    .optional()
    .describe("Suppress LinkedIn's auto-generated link preview card."),
  documentTitle: z
    .string()
    .min(1)
    .max(200)
    .optional()
    .describe(
      "Title rendered above the document carousel. LinkedIn requires a title on document/PDF posts; if omitted, Zernio falls back to the media item title and then the filename. Only valid when posting a single document (PDF/PPT/PPTX/DOC/DOCX) — i.e., when mediaItems is exactly one entry with type='document'."
    ),
};

const linkedinPostInput = z.object(linkedinPostInputShape);
export type LinkedInPostInput = z.infer<typeof linkedinPostInput>;

function validateMediaShape(mediaItems: MediaItem[] | undefined): void {
  if (!mediaItems || mediaItems.length === 0) return;
  const kinds = new Set(mediaItems.map((m) => m.type));
  if (kinds.size > 1) {
    throw new Error(
      "LinkedIn does not allow mixing media kinds in a single post. Use only images, only one video, or only one document."
    );
  }
  if (kinds.has("video") && mediaItems.length > 1) {
    throw new Error("LinkedIn allows at most 1 video per post.");
  }
  if (kinds.has("document") && mediaItems.length > 1) {
    throw new Error("LinkedIn allows at most 1 document per post.");
  }
}

function isSingleDocumentPost(mediaItems: MediaItem[] | undefined): boolean {
  return (
    mediaItems !== undefined &&
    mediaItems.length === 1 &&
    mediaItems[0]!.type === "document"
  );
}

export async function runLinkedinPost(
  client: ZernioClient,
  args: LinkedInPostInput
): Promise<ToolResultJson> {
  try {
    if (args.publishNow === true && args.scheduledAt) {
      throw new Error("Pass either publishNow=true or scheduledAt, not both.");
    }
    if (
      (!args.content || args.content.length === 0) &&
      (!args.mediaItems || args.mediaItems.length === 0)
    ) {
      throw new Error("Provide 'content', 'mediaItems', or both.");
    }
    validateMediaShape(args.mediaItems);

    if (args.documentTitle && !isSingleDocumentPost(args.mediaItems)) {
      throw new Error(
        "documentTitle is only valid on document/PDF posts (exactly one mediaItem with type='document')."
      );
    }

    const platformSpecificData: Record<string, unknown> = {};
    if (args.firstComment) platformSpecificData.firstComment = args.firstComment;
    if (args.disableLinkPreview !== undefined) {
      platformSpecificData.disableLinkPreview = args.disableLinkPreview;
    }
    if (args.documentTitle) {
      platformSpecificData.documentTitle = args.documentTitle;
    }

    const body: CreatePostBody = {
      content: args.content,
      mediaItems: args.mediaItems,
      platforms: [
        {
          platform: "linkedin",
          accountId: args.accountId,
          ...(Object.keys(platformSpecificData).length > 0
            ? { platformSpecificData }
            : {}),
        },
      ],
    };
    if (args.scheduledAt) {
      body.scheduledAt = args.scheduledAt;
    } else {
      body.publishNow = true;
    }

    const res = await client.createPost(body);
    const post = res.post;
    const status = post.status ?? (args.scheduledAt ? "scheduled" : "publishing");
    const summary = [
      `LinkedIn post ${status}.`,
      `id: ${post._id}`,
      post.platformPostUrl ? `url: ${post.platformPostUrl}` : undefined,
      args.scheduledAt ? `scheduledAt: ${args.scheduledAt}` : undefined,
    ]
      .filter(Boolean)
      .join("\n");
    return ok({ post, existingPost: res.existingPost }, summary);
  } catch (err) {
    return fail(err);
  }
}

export const linkedinPostMeta = {
  name: "zernio_linkedin_post",
  title: "Create / Schedule a LinkedIn Post",
  description:
    "Publish or schedule a LinkedIn post via Zernio. Modes: (1) text-only, (2) multi-image grid (up to 20 images, NOT a swipeable carousel), (3) single video, (4) single document/PDF — which is LinkedIn's native swipeable carousel surface (PDF, PPT, PPTX, DOC, DOCX up to 100MB / 300 pages). For 'a 3-image LinkedIn carousel', upload a 3-page PDF as a single mediaItem with type='document' and set documentTitle. Use 'firstComment' for external links to avoid LinkedIn's reach penalty.",
  inputShape: linkedinPostInputShape,
};
