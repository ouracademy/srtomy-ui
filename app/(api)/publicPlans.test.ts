import { afterEach, describe, expect, it, vi } from "vitest";

const load = async (serverApiUrl?: string) => {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_AUTH0_DOMAIN", "tenant.example.com");
  vi.stubEnv("NEXT_PUBLIC_AUTH0_CLIENT_ID", "client");
  vi.stubEnv("NEXT_PUBLIC_API_URL", "http://api.test");
  vi.stubEnv("SERVER_API_URL", serverApiUrl ?? "");
  return (await import("./publicPlans")).fetchPublicPlans;
};

const answer = (response: Response | Error) => {
  const fetch = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(
    () =>
      response instanceof Error
        ? Promise.reject(response)
        : Promise.resolve(response),
  );
  vi.stubGlobal("fetch", fetch);
  return fetch;
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("fetchPublicPlans", () => {
  it("answers the catalog of the API", async () => {
    const fetch = answer(Response.json({ trialDays: 15, plans: [] }));
    const fetchPublicPlans = await load();

    await expect(fetchPublicPlans()).resolves.toEqual({
      trialDays: 15,
      plans: [],
    });
    expect(fetch.mock.calls[0]).toEqual([
      "http://api.test/v1/public/plans",
      expect.anything(),
    ]);
  });

  it("asks SERVER_API_URL when it is set", async () => {
    const fetch = answer(Response.json({ plans: [] }));
    const fetchPublicPlans = await load("http://internal.test");

    await fetchPublicPlans();

    expect(fetch.mock.calls[0]?.[0]).toBe(
      "http://internal.test/v1/public/plans",
    );
  });

  it("answers nothing when the API says no, so the landing invents no price", async () => {
    answer(new Response(null, { status: 404 }));
    await expect((await load())()).resolves.toBeUndefined();
  });

  it("answers nothing when the API does not answer", async () => {
    answer(new Error("down"));
    await expect((await load())()).resolves.toBeUndefined();
  });
});
