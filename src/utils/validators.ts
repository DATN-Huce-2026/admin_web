import type { Rule } from "antd/es/form";

export function isSafeHttpUrl(value: string | null | undefined): value is string {
  if (!value) {
    return false;
  }
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function notBlankRule(message: string): Rule {
  return {
    validator: (_, value: string | undefined) =>
      value && !value.trim() ? Promise.reject(new Error(message)) : Promise.resolve(),
  };
}

export function maxUtf8BytesRule(maxBytes: number, message: string): Rule {
  return {
    validator: (_, value: string | undefined) =>
      value && new TextEncoder().encode(value).length > maxBytes
        ? Promise.reject(new Error(message))
        : Promise.resolve(),
  };
}

export function optionalHttpUrlRule(message: string): Rule {
  return {
    validator: (_, value: string | undefined) => {
      const trimmed = value?.trim();
      if (!trimmed) {
        return Promise.resolve();
      }
      return isSafeHttpUrl(trimmed) ? Promise.resolve() : Promise.reject(new Error(message));
    },
  };
}

