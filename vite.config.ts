import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

function requirePort(rawValue: string | undefined, key: string): number {
  if (!rawValue || !rawValue.trim()) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  const port = Number(rawValue);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error(`Invalid port in environment variable ${key}: "${rawValue}"`);
  }
  return port;
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const port = requirePort(env.VITE_PORT, "VITE_PORT");

  return {
    plugins: [react()],
    server: {
      port,
      strictPort: true,
    },
    preview: {
      port,
      strictPort: true,
    },
  };
});

