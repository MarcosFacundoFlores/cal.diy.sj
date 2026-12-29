import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { rateLimiter } from "./rateLimit";

const attempt = (identifier: string) => rateLimiter()({ rateLimitingType: "core", identifier });

async function useUpAttempts(identifier: string) {
  for (let i = 0; i < 10; i++) expect((await attempt(identifier)).success).toBe(true);
}

describe("rateLimiter without Unkey", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.stubEnv("UNKEY_ROOT_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_IS_E2E", "");
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it("blocks the 11th attempt in a minute and allows it again afterwards", async () => {
    await useUpAttempts("ana");

    const blocked = await attempt("ana");
    expect(blocked).toMatchObject({ success: false, remaining: 0, reset: Date.now() + 60_000 });

    vi.setSystemTime(blocked.reset);
    expect((await attempt("ana")).success).toBe(true);
  });

  it("counts each identifier and each kind of limit apart", async () => {
    await useUpAttempts("beto");

    expect((await attempt("carla")).success).toBe(true);
    expect((await rateLimiter()({ rateLimitingType: "common", identifier: "beto" })).success).toBe(true);
    expect((await attempt("beto")).success).toBe(false);
  });

  it("slows down banned IPs whatever limit they were given", async () => {
    vi.stubEnv("IP_BANLIST", JSON.stringify(["6.6.6.6"]));

    expect((await attempt("6.6.6.6")).success).toBe(true);
    expect((await attempt("6.6.6.6")).success).toBe(false);
  });

  it("stays out of the way in E2E runs", async () => {
    vi.stubEnv("NEXT_PUBLIC_IS_E2E", "1");

    await useUpAttempts("e2e");
    expect((await attempt("e2e")).success).toBe(true);
  });
});
