import { ZernioApiError } from "../zernio/errors.js";

export interface ToolResultJson {
  [key: string]: unknown;
  content: Array<{ type: "text"; text: string }>;
  structuredContent?: Record<string, unknown>;
  isError?: boolean;
}

export function ok(data: unknown, summary?: string): ToolResultJson {
  const text =
    summary !== undefined
      ? `${summary}\n\n${JSON.stringify(data, null, 2)}`
      : JSON.stringify(data, null, 2);
  return {
    content: [{ type: "text", text }],
    structuredContent: (data ?? {}) as Record<string, unknown>,
  };
}

export function fail(err: unknown): ToolResultJson {
  if (err instanceof ZernioApiError) {
    const body = {
      error: err.message,
      status: err.status,
      method: err.method,
      endpoint: err.endpoint,
      payload: err.payload,
    };
    return {
      content: [{ type: "text", text: JSON.stringify(body, null, 2) }],
      structuredContent: body,
      isError: true,
    };
  }
  const message = err instanceof Error ? err.message : String(err);
  return {
    content: [{ type: "text", text: message }],
    isError: true,
  };
}
