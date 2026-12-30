import { AxiosError, AxiosHeaders } from "axios";
import { describe, expect, it, vi } from "vitest";
import { notifyPlanLimit, onPlanLimit, planLimitOf } from "./planLimit";

const failure = (status: number, data?: unknown, url?: string) => {
  const config = { headers: new AxiosHeaders(), url };
  return new AxiosError("fail", "ERR", config, undefined, {
    status,
    statusText: "",
    headers: {},
    config,
    data,
  });
};

describe("planLimitOf", () => {
  it("reads the detail of a 402 the API sends for a limit of the plan", () => {
    const error = failure(402, {
      status: 402,
      detail: "El plan Gratis incluye 50 personas.",
      code: "limit.people",
    });

    expect(planLimitOf(error)).toEqual({
      detail: "El plan Gratis incluye 50 personas.",
      code: "limit.people",
    });
  });

  it("leaves the code out when the answer brings none", () => {
    expect(planLimitOf(failure(402, { detail: "No" }))).toEqual({
      detail: "No",
    });
  });

  it.each([
    ["/v1/me/invitations/i1/accept", true],
    ["/v1/invitations/token/accept", true],
    ["/v1/people", undefined],
  ])("tells whether %s was accepting an invitation", (url, fromInvitation) => {
    expect(planLimitOf(failure(402, {}, url))?.fromInvitation).toBe(
      fromInvitation,
    );
  });

  it("never stays mute: a 402 with no detail gets a generic sentence", () => {
    expect(planLimitOf(failure(402, {}))?.detail).toMatch(/plan/);
  });

  it.each([400, 403, 500, 503])("ignores a %i", (status) => {
    expect(planLimitOf(failure(status, { detail: "No" }))).toBeUndefined();
  });

  it("ignores a failure that is not an answer of the API", () => {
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
