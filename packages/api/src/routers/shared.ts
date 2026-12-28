import { sql } from "drizzle-orm";

export const nowSeconds = (): number => Math.floor(Date.now() / 1000);

export const secondsToIso = (
  seconds: number | null | undefined
): string | null => {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) {
    return null;
  }
  return new Date(seconds * 1000).toISOString();
};

export const atSeconds = (column: unknown) =>
  sql<number>`unixepoch(${column}, 'auto')`;

export const aiCaseLabel = (verdict: number): string => {
  if (verdict === 1) {
    return "malicious";
  }
  if (verdict === 2) {
    return "selfpromo";
  }
  return "allow";
};

export const parseJsonArray = (value: string | null): string[] => {
  if (!value) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
};
