import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  churchBilling,
  portalOnError,
  renderBillingPage,
} from "./page.test-utils";

const api = vi.hoisted(() => ({
  read: {} as unknown,
  mutate: vi.fn(),
  sync: vi.fn(),
  invoices: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(globalThis.location.search),
}));
vi.mock("@/app/(api)/generated", () => ({
  useGetOrganizationsByIdBilling: () => ({
    data: api.read,
    mutate: api.mutate,
  }),
  useGetMePermissions: () => ({ data: ["billing.manage"] }),
  usePostOrganizationsByIdBillingCheckout: () => ({ trigger: vi.fn() }),
  postOrganizationsByIdBillingSync: api.sync,
  getOrganizationsByIdBillingInvoices: api.invoices,
}));

const key = "billing-checkout:c1";
const synced = churchBilling({ plan: "BASIC", status: "ACTIVE" });
const invoice = (status: string, over: object = {}) => ({
  id: "inv-1",
  status,
  plan: "BASIC",
  periodStart: "2020-01-01",
  periodEnd: "2027-01-28",
  ...over,
});
const confirmed = "Tu pago se confirmó. Tienes Básico hasta el 28 de enero.";
const notCharged = "No se cobró nada y tu plan no cambió.";

beforeEach(() => {
  api.read = churchBilling();
  api.sync.mockResolvedValue(synced);
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  sessionStorage.clear();
  globalThis.history.replaceState(null, "", "/");
});

// Back from the checkout, with the payment saved before leaving.
const comeBack = async (
  pago: string,
  { saved = "inv-1", strict = false, revalidator = false } = {},
) => {
  if (saved) sessionStorage.setItem(key, saved);
  globalThis.history.replaceState(null, "", `/portal/c1/billing?pago=${pago}`);
  await renderBillingPage({ strict, revalidator });
};
const status = () => screen.getByRole("status");

describe("Plan y pagos, back from the checkout", () => {
  it.each(["completado", "cancelado"])(
    "confirms a paid payment with ?pago=%s, once and without repeating",
    async (pago) => {
      api.invoices.mockResolvedValue([invoice("PAID")]);

      await comeBack(pago, { strict: true });

      expect(await screen.findByText(confirmed)).toBeInTheDocument();
      expect(api.sync).toHaveBeenCalledExactlyOnceWith("c1");
      expect(api.mutate).toHaveBeenCalledWith(synced, { revalidate: false });
      expect(globalThis.location.search).toBe("");
      expect(sessionStorage.getItem(key)).toBeNull();

      cleanup();
      await renderBillingPage();
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
      expect(api.sync).toHaveBeenCalledTimes(1);
    },
  );

  it.each([
    [
      "that starts later",
      { periodStart: "2999-03-01", periodEnd: "2999-03-31" },
      "Tu pago se confirmó. Básico empieza el 1 de marzo de 2999 y vale hasta el 31 de marzo de 2999.",
    ],
    [
      "without period",
      { periodStart: undefined, periodEnd: undefined },
      "Tu pago se confirmó.",
    ],
  ])("says what a payment %s bought", async (_, over, text) => {
    api.invoices.mockResolvedValue([invoice("PAID", over)]);

    await comeBack("completado");

    expect(await screen.findByText(text)).toBeInTheDocument();
  });

  it("keeps the notice when every read is asked again", async () => {
    api.invoices.mockResolvedValue([invoice("PAID")]);
    await comeBack("completado", { revalidator: true });

    await userEvent.click(screen.getByRole("button", { name: "Releer todo" }));

    await vi.waitFor(() => expect(api.sync).toHaveBeenCalledTimes(2));
    expect(await screen.findByText(confirmed)).toBeInTheDocument();
  });

  it("says it is confirming a pending payment and can ask again", async () => {
    api.invoices.mockResolvedValueOnce([invoice("PENDING")]);
    api.invoices.mockResolvedValue([invoice("PAID")]);

    await comeBack("completado");
    expect(status()).toHaveTextContent("Estamos confirmando tu pago.");
    expect(sessionStorage.getItem(key)).toBe("inv-1");
    // Kept while it is not settled: a reload asks again.
    expect(globalThis.location.search).toBe("?pago=completado");

    await userEvent.click(
      screen.getByRole("button", { name: "Revisar de nuevo" }),
    );

    expect(await screen.findByText(confirmed)).toBeInTheDocument();
    expect(api.sync).toHaveBeenCalledTimes(2);
    expect(globalThis.location.search).toBe("");
  });

  it.each([
    ["a pending payment", "inv-1"],
    ["no saved payment", ""],
  ])("says nothing was charged on cancelling with %s", async (_, saved) => {
    api.invoices.mockResolvedValue([invoice("PENDING")]);

    await comeBack("cancelado", { saved });

    expect(status()).toHaveTextContent(notCharged);
  });

  it.each(["REJECTED", "CANCELLED", "EXPIRED"])(
    "says a %s payment did not go through",
    async (state) => {
      api.invoices.mockResolvedValue([invoice(state)]);

      await comeBack("completado");

      expect(status()).toHaveTextContent(
        "El pago no se completó y tu plan no cambió. Puedes intentarlo de nuevo.",
      );
      expect(sessionStorage.getItem(key)).toBeNull();
    },
  );

  it.each([
    ["no saved payment", ""],
    ["a saved id that is not of the church", "inv-of-another"],
  ])("confirms nothing typed by hand, with %s", async (_, saved) => {
    api.invoices.mockResolvedValue([invoice("PAID")]);

    await comeBack("completado", { saved });

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByText(/se confirmó/)).not.toBeInTheDocument();
    expect(api.sync).toHaveBeenCalledTimes(1);
  });

  it("does nothing with another value of pago", async () => {
    await comeBack("otro");

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(api.sync).not.toHaveBeenCalled();
    expect(globalThis.location.search).toBe("?pago=otro");
  });

  it.each([
    ["the sync", api.sync],
    ["the payments", api.invoices],
  ])(
    "keeps the plan when reading %s fails, and can ask again",
    async (_, request) => {
      api.invoices.mockResolvedValue([invoice("PAID")]);
      request.mockRejectedValueOnce(new Error("503"));

      await comeBack("completado");

      expect(status()).toHaveTextContent("No pudimos revisar tu pago.");
      expect(status()).not.toHaveTextContent(/confirmó|cobró/);
      // The notice says it: no toast of the portal on top.
      expect(portalOnError).not.toHaveBeenCalled();
      expect(screen.getByRole("heading", { name: "Básico" })).toBeVisible();
      expect(globalThis.location.search).toBe("?pago=completado");

      await userEvent.click(
        screen.getByRole("button", { name: "Revisar de nuevo" }),
      );
      expect(await screen.findByText(confirmed)).toBeInTheDocument();
    },
  );
});
