import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CONSENT_KEY,
  isConsentReopened,
  readConsent,
  reopenConsent,
  saveConsent,
  subscribeConsent,
} from "./cookieConsentStorage";

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("cookieConsent", () => {
  it("has no choice on a first visit", () => {
    expect(readConsent()).toBeNull();
  });

  it("stores only the choice and its date", () => {
    vi.useFakeTimers({ now: new Date("2026-12-12T10:00:00Z") });

    saveConsent("accepted");

    expect(JSON.parse(localStorage.getItem(CONSENT_KEY) ?? "")).toEqual({
      choice: "accepted",
      date: "2026-12-12T10:00:00.000Z",
    });
    expect(readConsent()).toBe("accepted");
  });

  it("replaces an earlier choice", () => {
    saveConsent("accepted");
    saveConsent("rejected");

    expect(readConsent()).toBe("rejected");
  });

  it.each([
    ["text that is not JSON", "accepted"],
    ["an unknown choice", JSON.stringify({ choice: "maybe", date: "x" })],
    ["a choice without its date", JSON.stringify({ choice: "accepted" })],
  ])("treats %s as no choice", (_, stored) => {
    localStorage.setItem(CONSENT_KEY, stored);

    expect(readConsent()).toBeNull();
  });

  it("treats a storage the browser refuses as no choice, without throwing", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });

    expect(readConsent()).toBeNull();
  });

  it("keeps a choice the browser refuses to store until the page reloads", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });

    expect(() => saveConsent("rejected")).not.toThrow();
    expect(readConsent()).toBe("rejected");
    vi.restoreAllMocks();
    saveConsent("accepted");
    expect(readConsent()).toBe("accepted");
  });

  it("tells its subscribers when the choice changes or the banner is reopened", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeConsent(listener);

    saveConsent("rejected");
    expect(isConsentReopened()).toBe(false);
    reopenConsent();
    expect(isConsentReopened()).toBe(true);
    saveConsent("accepted");
    expect(isConsentReopened()).toBe(false);
    unsubscribe();
    reopenConsent();

    expect(listener).toHaveBeenCalledTimes(3);
  });

  it("tells its subscribers when another tab changes the choice", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeConsent(listener);

    globalThis.dispatchEvent(new StorageEvent("storage", { key: CONSENT_KEY }));
    globalThis.dispatchEvent(new StorageEvent("storage", { key: "other" }));
    unsubscribe();

    expect(listener).toHaveBeenCalledTimes(1);
  });
});
