export interface ZernioErrorPayload {
  error?: string;
  code?: string;
  type?: string;
  message?: string;
  [key: string]: unknown;
}

export class ZernioApiError extends Error {
  public readonly status: number;
  public readonly endpoint: string;
  public readonly method: string;
  public readonly payload: ZernioErrorPayload;
  public readonly requestId: string | undefined;

  constructor(args: {
    status: number;
    endpoint: string;
    method: string;
    payload: ZernioErrorPayload;
    requestId?: string;
  }) {
    const detail =
      args.payload.error ||
      args.payload.message ||
      args.payload.code ||
      "Zernio API request failed";
    super(`[${args.status}] ${args.method} ${args.endpoint} → ${detail}`);
    this.name = "ZernioApiError";
    this.status = args.status;
    this.endpoint = args.endpoint;
    this.method = args.method;
    this.payload = args.payload;
    this.requestId = args.requestId;
  }
}
