import { describe, expect, it } from "vitest";
import { apiBaseUrl } from "./apiUrl";

describe("api base url", () => {
  it("points at the machine that served the bundle", () => {
    expect(apiBaseUrl("192.168.31.215:8081")).toBe("http://192.168.31.215:8787");
  });

  it("adds the api port when the dev server reports none", () => {
    expect(apiBaseUrl("10.0.0.5")).toBe("http://10.0.0.5:8787");
  });

  it("prefers an explicit override and drops its trailing slash", () => {
    expect(apiBaseUrl("192.168.31.215:8081", "https://api.example.com/")).toBe("https://api.example.com");
  });

  it("ignores an override that is only whitespace", () => {
    expect(apiBaseUrl("192.168.31.215:8081", "   ")).toBe("http://192.168.31.215:8787");
  });

  it("wraps an ipv6 dev server in brackets", () => {
    expect(apiBaseUrl("[fd00::1]:8081")).toBe("http://[fd00::1]:8787");
  });

  it("tolerates a host uri that already carries a scheme", () => {
    expect(apiBaseUrl("http://192.168.31.215:8081")).toBe("http://192.168.31.215:8787");
  });

  it("falls back to loopback when there is no dev server host", () => {
    expect(apiBaseUrl(null)).toBe("http://localhost:8787");
    expect(apiBaseUrl(undefined)).toBe("http://localhost:8787");
    expect(apiBaseUrl("not a host")).toBe("http://localhost:8787");
  });
});
