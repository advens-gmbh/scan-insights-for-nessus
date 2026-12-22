import { describe, expect, it } from "vitest";
import { isNewer, releaseFrom } from "./updates";

describe("isNewer", () => {
  it("compares each part as a number", () => {
    expect(isNewer("1.1.0", "1.0.0")).toBe(true);
    expect(isNewer("v1.0.10", "1.0.9")).toBe(true);
    expect(isNewer("2.0.0", "1.9.9")).toBe(true);
  });

  it("is false for the same or an older version, and for anything that isn't a version", () => {
    expect(isNewer("1.0.0", "1.0.0")).toBe(false);
    expect(isNewer("v0.9.0", "1.0.0")).toBe(false);
    expect(isNewer("1.1.0-beta", "1.0.0")).toBe(false);
    expect(isNewer("latest", "1.0.0")).toBe(false);
    expect(isNewer("1.1.0", "")).toBe(false);
  });
});

describe("releaseFrom", () => {
  it("takes the version and date from GitHub's answer and builds the link itself", () => {
    expect(releaseFrom({ tag_name: "v1.1.0", published_at: "2026-12-04T10:00:00Z", html_url: "https://evil.example/" })).toEqual({
      version: "1.1.0",
      published: "2026-12-04T10:00:00Z",
      url: "https://github.com/advens-gmbh/scan-insights-for-nessus/releases/tag/v1.1.0",
    });
  });

  it("refuses an answer without a usable version", () => {
    expect(releaseFrom({ tag_name: "v1.1.0/../../x" })).toBeNull();
    expect(releaseFrom({ message: "Not Found" })).toBeNull();
    expect(releaseFrom(null)).toBeNull();
  });

  it("drops a date it can't read", () => {
    expect(releaseFrom({ tag_name: "1.2.3", published_at: "soon" })?.published).toBeNull();
  });
});
