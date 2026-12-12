import { z } from "zod";

/**
 * The visitor's choice about tracking scripts (Google Tag Manager), kept on this device only:
 * no cookie of our own, no server call, nothing but the choice and its date (ouracademy/srtomy-ui#240).
 */
export type ConsentChoice = "accepted" | "rejected";

export const CONSENT_KEY = "srtomy.cookie-consent";

const storedConsent = z.object({
  choice: z.enum(["accepted", "rejected"]),
  date: z.string(),
});

const CHANGED = "srtomy:cookie-consent";

// Reopening from the footer is not stored: it only lasts until the visitor chooses again.
let reopened = false;
// A choice the browser refused to store: it holds on this page, and the banner asks again after
// a reload.
let unstored: ConsentChoice | null = null;

const notify = () => globalThis.dispatchEvent(new Event(CHANGED));

const parse = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

/** The visitor's choice, or null when there is none. */
export function readConsent(): ConsentChoice | null {
  if (unstored) return unstored;
  let text: string | null;
  try {
    text = localStorage.getItem(CONSENT_KEY);
  } catch {
    return null;
  }
  if (text === null) return null;
  const stored = storedConsent.safeParse(parse(text));
  return stored.success ? stored.data.choice : null;
}

export function saveConsent(choice: ConsentChoice) {
  try {
    localStorage.setItem(
      CONSENT_KEY,
      JSON.stringify({ choice, date: new Date().toISOString() }),
    );
    unstored = null;
  } catch {
    unstored = choice;
  }
  reopened = false;
  notify();
}

/** Shows the banner again, for the visitor to change the choice. */
export function reopenConsent() {
  reopened = true;
  notify();
}

export const isConsentReopened = () => reopened;

/** For useSyncExternalStore: this tab's changes and the other tabs' ones. */
export function subscribeConsent(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === CONSENT_KEY) listener();
  };
  globalThis.addEventListener(CHANGED, listener);
  globalThis.addEventListener("storage", onStorage);
  return () => {
    globalThis.removeEventListener(CHANGED, listener);
    globalThis.removeEventListener("storage", onStorage);
  };
}
