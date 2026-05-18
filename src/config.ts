import "dotenv/config";

export interface ZernioConfig {
  apiKey: string;
  baseUrl: string;
}

const DEFAULT_BASE_URL = "https://zernio.com/api/v1";

const API_KEY_RE = /^sk_[a-f0-9]{64}$/;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): ZernioConfig {
  const apiKey = env.ZERNIO_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "ZERNIO_API_KEY is required. Set it in your environment or .env file."
    );
  }
  if (!API_KEY_RE.test(apiKey)) {
    throw new Error(
      "ZERNIO_API_KEY format is invalid. Expected 'sk_' followed by 64 hex characters."
    );
  }
  const baseUrl = (env.ZERNIO_BASE_URL?.trim() || DEFAULT_BASE_URL).replace(
    /\/+$/,
    ""
  );
  if (!baseUrl.startsWith("https://")) {
    throw new Error("ZERNIO_BASE_URL must use HTTPS.");
  }
  return { apiKey, baseUrl };
}
