import "@testing-library/jest-dom/vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CookieConsent } from "./CookieConsent";
import {
  CONSENT_KEY,
  readConsent,
  reopenConsent,
} from "./cookieConsentStorage";

// The real component adds <script> tags through next/script; the test only needs to know
// whether it was mounted and with which container id.
vi.mock("@next/third-parties/google", () => ({
  GoogleTagManager: ({ gtmId }: { gtmId: string }) => (
    <div data-testid="gtm">{gtmId}</div>
  ),
}));

const store = (choice: string) =>
  localStorage.setItem(
    CONSENT_KEY,
    JSON.stringify({ choice, date: "2026-12-01T00:00:00.000Z" }),
  );

const banner = () => screen.queryByRole("region", { name: "Aviso de cookies" });
const tagManager = () => screen.queryByTestId("gtm");

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("CookieConsent", () => {
  it("shows the banner and does not load Google Tag Manager before a choice", () => {
    render(<CookieConsent />);

    expect(banner()).toBeVisible();
    expect(tagManager()).not.toBeInTheDocument();
  });

  it("loads Google Tag Manager once the visitor accepts, and remembers it", async () => {
    const user = userEvent.setup();
    render(<CookieConsent />);

    await user.click(screen.getByRole("button", { name: "Aceptar" }));

    expect(banner()).not.toBeInTheDocument();
    expect(tagManager()).toHaveTextContent("GTM-KHZ22MM9");
    expect(readConsent()).toBe("accepted");
  });

  it("never loads Google Tag Manager when the visitor rejects", async () => {
    const user = userEvent.setup();
    render(<CookieConsent />);

    await user.click(screen.getByRole("button", { name: "Rechazar" }));

    expect(banner()).not.toBeInTheDocument();
    expect(tagManager()).not.toBeInTheDocument();
    expect(readConsent()).toBe("rejected");
  });

  it.each([
    ["accepted", true],
    ["rejected", false],
  ])(
    "with a stored %s choice hides the banner and follows it",
    (choice, loaded) => {
      store(choice);

      render(<CookieConsent />);

      expect(banner()).not.toBeInTheDocument();
      expect(tagManager() !== null).toBe(loaded);
    },
  );

  it("shows the banner again when reopened, with the focus on it", async () => {
    store("accepted");
    render(<CookieConsent />);

    act(() => reopenConsent());

    expect(banner()).toBeVisible();
    expect(banner()).toHaveFocus();
  });

  it("stops loading Google Tag Manager when an accepted choice is changed to rejected", async () => {
    const user = userEvent.setup();
    store("accepted");
    render(<CookieConsent />);
    act(() => reopenConsent());

    await user.click(screen.getByRole("button", { name: "Rechazar" }));

    expect(readConsent()).toBe("rejected");
    expect(tagManager()).not.toBeInTheDocument();
  });

  it("gives both buttons the same weight and lets the keyboard use them", async () => {
    const user = userEvent.setup();
    render(<CookieConsent />);
    const accept = screen.getByRole("button", { name: "Aceptar" });
    const reject = screen.getByRole("button", { name: "Rechazar" });

    expect(accept.className).toBe(reject.className);
    await user.tab();
    await user.tab();
    await user.tab();
    expect(reject).toHaveFocus();
    await user.keyboard("{Enter}");

    expect(readConsent()).toBe("rejected");
  });

  it("explains the choice in plain words, without naming the tool", () => {
    render(<CookieConsent />);

    expect(banner()).toHaveTextContent(
      "Usamos cookies de medición para saber cómo se usa el sitio y mejorarlo, solo si lo aceptas.",
    );
    expect(banner()).not.toHaveTextContent("Google Tag Manager");
  });

  it("links to the privacy policy", () => {
    render(<CookieConsent />);

    expect(
      screen.getByRole("link", { name: "Política de privacidad" }),
    ).toHaveAttribute("href", "/privacy-policy");
  });
});
