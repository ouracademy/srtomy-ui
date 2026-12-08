import { beforeEach, describe, expect, it, vi } from "vitest";
import type { FlagDefinition } from "./registry";

const flag = (key: string): FlagDefinition => ({
  key,
  type: "ops",
  defaultValue: false,
  ticket: "ouracademy/srtomy-ui#1",
});
const registry = [flag("ops_disable_a"), flag("ops_disable_b")];

const mocks = vi.hoisted(() => ({
  env: {} as Record<string, unknown>,
  createPostHogAdapter: vi.fn(() => () => "adapter"),
  flag: vi.fn((definition: object) => definition),
  evaluate: vi.fn(),
}));
vi.mock("../../env", () => ({ env: mocks.env }));
vi.mock("@flags-sdk/posthog", () => ({
  createPostHogAdapter: mocks.createPostHogAdapter,
}));
vi.mock("next/server", () => ({ connection: vi.fn() }));
vi.mock("flags/next", () => ({ flag: mocks.flag, evaluate: mocks.evaluate }));
vi.mock("./registry", () => ({
  flagRegistry: [
    {
      key: "ops_disable_a",
      type: "ops",
      defaultValue: false,
      ticket: "ouracademy/srtomy-ui#1",
    },
  ],
}));

const { getFlagValues, resolveFlags } = await import("./flagValues");

beforeEach(() => {
  for (const key of Object.keys(mocks.env)) delete mocks.env[key];
  vi.clearAllMocks();
});

describe("resolveFlags", () => {
  it("is every default (off) without a provider", async () => {
    expect(await resolveFlags(registry, undefined)).toEqual({
      ops_disable_a: false,
      ops_disable_b: false,
    });
  });

  it("takes what the provider says and ignores keys it does not know", async () => {
    const provider = async () => ({ ops_disable_b: true, stranger: true });
    expect(await resolveFlags(registry, provider)).toEqual({
      ops_disable_a: false,
      ops_disable_b: true,
    });
  });

  it("falls back to off when the provider fails", async () => {
    const provider = async () => {
      throw new Error("timeout");
    };
    expect(await resolveFlags(registry, provider)).toEqual({
      ops_disable_a: false,
      ops_disable_b: false,
    });
  });
});

describe("getFlagValues", () => {
  it("calls nobody without configuration", async () => {
    expect(await getFlagValues()).toEqual({ ops_disable_a: false });
    expect(mocks.createPostHogAdapter).not.toHaveBeenCalled();
    expect(mocks.evaluate).not.toHaveBeenCalled();
  });

  it("uses the fixed values of the e2e server instead of PostHog", async () => {
    mocks.env.FLAGS_FIXED_VALUES = { ops_disable_a: true };
    mocks.env.POSTHOG_PROJECT_API_KEY = "key";
    mocks.env.POSTHOG_HOST = "https://posthog.test";
    expect(await getFlagValues()).toEqual({ ops_disable_a: true });
    expect(mocks.createPostHogAdapter).not.toHaveBeenCalled();
  });

  it("asks PostHog with the constant id and sends no events", async () => {
    mocks.env.POSTHOG_PROJECT_API_KEY = "key";
    mocks.env.POSTHOG_HOST = "https://posthog.test";
    mocks.evaluate.mockResolvedValue([true]);
    expect(await getFlagValues()).toEqual({ ops_disable_a: true });
    const [{ postHogOptions }] = mocks.createPostHogAdapter.mock
      .calls[0] as unknown as [{ postHogOptions: Record<string, unknown> }];
    expect(postHogOptions).toMatchObject({
      host: "https://posthog.test",
      disableGeoip: true,
      featureFlagsRequestMaxRetries: 0,
    });
    expect((postHogOptions.before_send as () => unknown)()).toBeNull();
    const [definition] = mocks.flag.mock.calls[0] as unknown as [
      { key: string; defaultValue: boolean; identify: () => unknown },
    ];
    expect(definition).toMatchObject({
      key: "ops_disable_a",
      defaultValue: false,
    });
    expect(definition.identify()).toEqual({ distinctId: "ovejafiel" });
  });
});
