type EnvKey = keyof ImportMetaEnv;

function requireEnv(key: EnvKey): string {
  const value = import.meta.env[key];
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value.trim();
}

function requirePositiveIntEnv(key: EnvKey): number {
  const rawValue = requireEnv(key);
  const parsed = Number(rawValue);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`Environment variable ${key} must be a positive integer, got "${rawValue}"`);
  }
  return parsed;
}

export const env = {
  appTitle: requireEnv("VITE_APP_TITLE"),
  apiBaseUrl: requireEnv("VITE_API_BASE_URL"),
  apiTimeoutMs: requirePositiveIntEnv("VITE_API_TIMEOUT_MS"),
  tokenStorageKey: requireEnv("VITE_TOKEN_STORAGE_KEY"),
} as const;

