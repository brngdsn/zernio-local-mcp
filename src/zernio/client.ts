import { randomUUID } from "node:crypto";
import { ZernioApiError, type ZernioErrorPayload } from "./errors.js";
import type {
  CreatePostBody,
  CreatePostResponse,
  GetPostResponse,
  ListAccountsResponse,
  PresignResponse,
  ZernioPlatform,
} from "./types.js";

export interface ZernioClientOptions {
  apiKey: string;
  baseUrl: string;
  fetchImpl?: typeof fetch;
}

interface RequestOpts {
  method: "GET" | "POST" | "PATCH" | "DELETE" | "PUT";
  path: string;
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
  /** Pass to leverage Zernio's 5-minute idempotency window. Defaults to a fresh UUID. */
  requestId?: string;
}

export class ZernioClient {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;

  constructor(opts: ZernioClientOptions) {
    this.apiKey = opts.apiKey;
    this.baseUrl = opts.baseUrl;
    this.fetchImpl = opts.fetchImpl ?? globalThis.fetch;
  }

  private buildUrl(path: string, query?: RequestOpts["query"]): string {
    const url = new URL(`${this.baseUrl}${path.startsWith("/") ? path : `/${path}`}`);
    if (query) {
      for (const [k, v] of Object.entries(query)) {
        if (v !== undefined && v !== null && v !== "") {
          url.searchParams.set(k, String(v));
        }
      }
    }
    return url.toString();
  }

  private async request<T>(opts: RequestOpts): Promise<T> {
    const url = this.buildUrl(opts.path, opts.query);
    const requestId = opts.requestId ?? randomUUID();
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.apiKey}`,
      Accept: "application/json",
      "x-request-id": requestId,
    };
    if (opts.body !== undefined) {
      headers["Content-Type"] = "application/json";
    }
    const res = await this.fetchImpl(url, {
      method: opts.method,
      headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    });
    const text = await res.text();
    let parsed: unknown = undefined;
    if (text.length > 0) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = { error: text } satisfies ZernioErrorPayload;
      }
    }
    if (!res.ok) {
      throw new ZernioApiError({
        status: res.status,
        endpoint: opts.path,
        method: opts.method,
        payload: (parsed as ZernioErrorPayload) ?? { error: res.statusText },
        requestId,
      });
    }
    return parsed as T;
  }

  // ---------- Accounts ----------

  async listAccounts(filter?: { platform?: ZernioPlatform }): Promise<ListAccountsResponse> {
    const res = await this.request<ListAccountsResponse>({
      method: "GET",
      path: "/accounts",
    });
    if (filter?.platform) {
      return {
        ...res,
        accounts: res.accounts.filter((a) => a.platform === filter.platform),
      };
    }
    return res;
  }

  // ---------- Media ----------

  async presignUpload(args: {
    filename: string;
    contentType: string;
  }): Promise<PresignResponse> {
    return this.request<PresignResponse>({
      method: "POST",
      path: "/media/presign",
      body: { filename: args.filename, contentType: args.contentType },
    });
  }

  /** PUTs the file body to the presigned URL. No Authorization header on this request. */
  async putToPresigned(args: {
    uploadUrl: string;
    contentType: string;
    body: Uint8Array;
  }): Promise<void> {
    const res = await this.fetchImpl(args.uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": args.contentType },
      body: args.body,
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(
        `Presigned upload failed: HTTP ${res.status} ${res.statusText} — ${text.slice(0, 500)}`
      );
    }
  }

  // ---------- Posts ----------

  async createPost(body: CreatePostBody): Promise<CreatePostResponse> {
    return this.request<CreatePostResponse>({
      method: "POST",
      path: "/posts",
      body,
    });
  }

  async getPost(id: string): Promise<GetPostResponse> {
    return this.request<GetPostResponse>({
      method: "GET",
      path: `/posts/${encodeURIComponent(id)}`,
    });
  }
}
