export const APP_VERSION = typeof __APP_VERSION__ === "string" ? __APP_VERSION__ : "";

const REPO = "advens-gmbh/scan-insights-for-nessus";
const LATEST_URL = `https://api.github.com/repos/${REPO}/releases/latest`;
const TIMEOUT_MS = 10_000;

export interface Release {
  version: string;        // "1.1.0"
  published: string | null;
  url: string;
}// Release

function parseVersion(text: string): number[] | null {
  const m = /^v?(\d{1,6})\.(\d{1,6})\.(\d{1,6})$/.exec(text.trim());
  return m ? m.slice(1).map(Number) : null;
}// parseVersion

export function isNewer(latest: string, current: string): boolean {
  const a = parseVersion(latest);
  const b = parseVersion(current);
  if (!a || !b) {
    return false;
  }
  const i = a.findIndex((n, k) => n !== b[k]);
  return i >= 0 && a[i] > b[i];
}// isNewer

export function releaseFrom(answer: unknown): Release | null {
  const { tag_name: tag, published_at: published } = (answer ?? {}) as { tag_name?: unknown; published_at?: unknown };
  if (typeof tag !== "string" || !parseVersion(tag)) {
    return null;
  }
  return {
    version: tag.trim().replace(/^v/, ""),
    published: typeof published === "string" && !isNaN(Date.parse(published)) ? published : null,
    url: `https://github.com/${REPO}/releases/tag/${encodeURIComponent(tag.trim())}`,
  };
}// releaseFrom

export async function fetchLatestRelease(): Promise<Release> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(LATEST_URL, {
      headers: { Accept: "application/vnd.github+json" },
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: abort.signal,
    });
    if (!res.ok) {
      throw new Error(`GitHub answered ${res.status}`);
    }
    const release = releaseFrom(await res.json());
    if (!release) {
      throw new Error("GitHub's answer has no version number");
    }
    return release;
  } finally {
    clearTimeout(timer);
  }
}// fetchLatestRelease
