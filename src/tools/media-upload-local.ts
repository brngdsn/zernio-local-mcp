import { z } from "zod";
import type { ZernioClient } from "../zernio/client.js";
import { resolveLocalFile, SUPPORTED_EXTENSIONS } from "../zernio/media.js";
import { fail, ok, type ToolResultJson } from "./result.js";

export const mediaUploadLocalInputShape = {
  path: z
    .string()
    .min(1)
    .describe(
      `Absolute (or cwd-relative) path to a local file. Supported extensions: ${SUPPORTED_EXTENSIONS.join(
        ", "
      )}.`
    ),
};

const mediaUploadLocalInput = z.object(mediaUploadLocalInputShape);

export type MediaUploadLocalInput = z.infer<typeof mediaUploadLocalInput>;

export async function runMediaUploadLocal(
  client: ZernioClient,
  args: MediaUploadLocalInput
): Promise<ToolResultJson> {
  try {
    const file = await resolveLocalFile(args.path);
    const presign = await client.presignUpload({
      filename: file.filename,
      contentType: file.contentType,
    });
    await client.putToPresigned({
      uploadUrl: presign.uploadUrl,
      contentType: file.contentType,
      body: file.body,
    });
    const payload = {
      publicUrl: presign.publicUrl,
      type: file.mediaType,
      contentType: file.contentType,
      filename: file.filename,
      sizeBytes: file.size,
      key: presign.key,
    };
    return ok(
      payload,
      `Uploaded ${file.filename} (${file.contentType}, ${file.size} bytes). Use 'publicUrl' as a media item URL with type='${file.mediaType}'.`
    );
  } catch (err) {
    return fail(err);
  }
}

export const mediaUploadLocalMeta = {
  name: "zernio_media_upload_local",
  title: "Upload a local file to Zernio",
  description:
    "Upload a local image/video/PDF to Zernio's storage via presigned URL. Returns a publicUrl suitable for use in mediaItems of a post.",
  inputShape: mediaUploadLocalInputShape,
};
