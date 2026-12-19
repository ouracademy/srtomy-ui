import { AxiosError, AxiosHeaders } from "axios";
import { describe, expect, it, vi } from "vitest";
import { notifyPlanLimit, onPlanLimit, planLimitOf } from "./planLimit";

const failure = (status: number, data?: unknown) =>
  new AxiosError("fail", "ERR", undefined, undefined, {
    status,
    statusText: "",
    headers: {},
    config: { headers: new AxiosHeaders() },
    data,
  });

describe("planLimitOf", () => {
  it("reads the detail of a 402 the API sends for a limit of the plan", () => {
    const error = failure(402, {
      status: 402,
      detail: "El plan Gratis incluye 50 personas.",
      code: "limit.people",
    });

    expect(planLimitOf(error)).toEqual({
      detail: "El plan Gratis incluye 50 personas.",
    });
  });

  it("never stays mute: a 402 with no detail gets a generic sentence", () => {
    expect(planLimitOf(failure(402, {}))?.detail).toMatch(/plan/);
  });

  it("ignores any other failure", () => {
    expect(planLimitOf(failure(403, { detail: "No" }))).toBeUndefined();
    expect(planLimitOf(new Error("boom"))).toBeUndefined();
  });
});

describe("onPlanLimit", () => {
  it("tells the listener each limit that is announced, until it is removed", () => {
    const listener = vi.fn();
    const remove = onPlanLimit(listener);

    notifyPlanLimit({ detail: "uno" });
    remove();
    notifyPlanLimit({ detail: "dos" });

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith({ detail: "uno" });
  });
});
