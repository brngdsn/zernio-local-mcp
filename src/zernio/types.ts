export type ZernioPlatform =
  | "linkedin"
  | "twitter"
  | "instagram"
  | "tiktok"
  | "facebook"
  | "threads"
  | "youtube"
  | "bluesky"
  | "pinterest"
  | "reddit"
  | "snapchat"
  | "telegram"
  | "googlebusiness";

export type MediaType = "image" | "video" | "document";

export interface MediaItem {
  url: string;
  type: MediaType;
  altText?: string;
}

export interface PlatformTarget {
  platform: ZernioPlatform;
  accountId: string;
  platformSpecificData?: Record<string, unknown>;
}

export interface ZernioAccount {
  _id: string;
  platform: ZernioPlatform;
  displayName?: string;
  username?: string;
  isActive?: boolean;
  enabled?: boolean;
  profileId?: { _id: string; name?: string } | string;
  [key: string]: unknown;
}

export interface ListAccountsResponse {
  accounts: ZernioAccount[];
  hasAnalyticsAccess?: boolean;
}

export interface PresignResponse {
  uploadUrl: string;
  publicUrl: string;
  key?: string;
  expiresIn?: number;
}

export interface CreatePostBody {
  content?: string;
  mediaItems?: MediaItem[];
  platforms: PlatformTarget[];
  publishNow?: boolean;
  scheduledAt?: string;
}

export interface ZernioPost {
  _id: string;
  content?: string;
  status?: string;
  scheduledAt?: string;
  publishedAt?: string;
  mediaItems?: MediaItem[];
  platforms?: PlatformTarget[];
  platformPostUrl?: string;
  [key: string]: unknown;
}

export interface CreatePostResponse {
  post: ZernioPost;
  existingPost?: ZernioPost;
}

export interface GetPostResponse {
  post: ZernioPost;
}
