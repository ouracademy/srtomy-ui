import { act, cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  apiError,
  churchBilling,
  deferred,
  renderBillingPage,
} from "./page.test-utils";
import { card } from "./planCard.test-utils";

const api = vi.hoisted(() => ({
  billing: {} as unknown,
  checkout: vi.fn(),
  mutationOptions: [] as unknown[],
}));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/app/(api)/generated", () => ({
  useGetOrganizationsByIdBilling: () => ({ data: api.billing }),
  useGetMePermissions: () => ({ data: ["billing.manage"] }),
  usePostOrganizationsByIdBillingCheckout: (
    _: string,
    options: { swr: { onError: () => void } },
  ) => {
    api.mutationOptions.push(options);
    return { trigger: api.checkout };
  },
}));

const assign = vi.fn();
const url = "https://pay.example/checkout/1";
const answer = (over: object = {}) => ({
  invoiceId: "inv-1",
  checkoutUrl: url,
  amount: 34,
  discount: 0,
  currency: "PEN",
  ...over,
});

beforeEach(() => {
  api.billing = churchBilling();
  vi.stubGlobal("location", {
    origin: "https://portal.example",
    href: "https://portal.example/portal/c1/billing",
    search: "",
    assign,
  });
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  sessionStorage.clear();
});

const button = (plan: string, name: string) =>
  card(plan).getByRole("button", { name });
const allButtons = () =>
  screen.getAllByRole("button", { name: /un (mes|año)/ });

describe("Plan y pagos, paying", () => {
  it.each([
    ["Básico", "Pagar un mes", { plan: "BASIC", months: 1 }],
    ["Completo", "Pagar un año", { plan: "COMPLETE", months: 12 }],
  ])("creates one payment for %s, «%s»", async (plan, name, body) => {
    const request = deferred<unknown>();
    api.checkout.mockReturnValue(request.promise);
    await renderBillingPage();

    await userEvent.dblClick(button(plan, name));

    expect(api.checkout).toHaveBeenCalledExactlyOnceWith(body);
    for (const each of allButtons()) expect(each).toBeDisabled();
    expect(
      within(button(plan, name)).getByRole("progressbar"),
    ).toBeInTheDocument();
  });

  it("goes to the checkout and remembers the payment, without unblocking", async () => {
    api.checkout.mockResolvedValue(answer());
    await renderBillingPage();

    await userEvent.click(button("Completo", "Pagar un mes"));

    expect(assign).toHaveBeenCalledExactlyOnceWith(url);
    expect(sessionStorage.getItem("billing-checkout:c1")).toBe("inv-1");
    for (const each of allButtons()) expect(each).toBeDisabled();
  });

  it("unblocks when the browser restores the page on «Atrás»", async () => {
    api.checkout.mockResolvedValue(answer());
    await renderBillingPage();
    await userEvent.click(button("Completo", "Pagar un mes"));

    const restored = new Event("pageshow") as PageTransitionEvent;
    Object.defineProperty(restored, "persisted", { value: true });
    act(() => void globalThis.dispatchEvent(restored));

    expect(button("Completo", "Pagar un mes")).toBeEnabled();
  });

  it.each(["http://other.example/pay", "javascript:alert(1)", ""])(
    "does not open %j and says it failed",
    async (checkoutUrl) => {
      api.checkout.mockResolvedValue(answer({ checkoutUrl }));
      await renderBillingPage();

      await userEvent.click(button("Básico", "Pagar un mes"));

      expect(assign).not.toHaveBeenCalled();
      expect(screen.getByText("No se pudo crear el pago")).toBeInTheDocument();
      expect(button("Básico", "Pagar un mes")).toBeEnabled();
    },
  );

  it.each([
    [400, "Ya recibimos ese pago"],
    [409, "Hay otro pago creándose. Intenta de nuevo."],
    [503, "La pasarela de pagos no responde."],
  ])(
    "shows the message of a %s as it is and lets the person retry",
    async (status, detail) => {
      api.checkout.mockRejectedValueOnce(apiError(status, detail));
      api.checkout.mockResolvedValue(answer());
      await renderBillingPage();

      await userEvent.click(button("Básico", "Pagar un mes"));
      expect(screen.getByText(detail)).toBeInTheDocument();
      // Its own message: the portal's global one stays quiet.
      expect(api.mutationOptions.at(-1)).toMatchObject({
        swr: { onError: expect.any(Function) },
      });
      await userEvent.click(button("Básico", "Pagar un mes"));

      expect(assign).toHaveBeenCalledWith(url);
    },
  );

  const upgrade = async (amounts = { amount: 29.5, discount: 4.5 }) => {
    api.billing = churchBilling({
      plan: "BASIC",
      status: "ACTIVE",
      paidUntil: "2027-03-10",
    });
    api.checkout.mockResolvedValue(answer(amounts));
    await renderBillingPage();
    await userEvent.click(button("Completo", "Pagar un mes"));
    return screen.getByRole("dialog", { name: "Tu pago tiene un descuento" });
  };

  it("shows price, discount and total before leaving", async () => {
    const dialog = await upgrade();

    expect(dialog).toHaveTextContent("PrecioS/ 34");
    expect(dialog).toHaveTextContent(
      "Descuento por los días de Básico sin usar− S/ 4,50",
    );
    expect(dialog).toHaveTextContent("Total a pagarS/ 29,50");
    expect(assign).not.toHaveBeenCalled();

    await userEvent.click(
      within(dialog).getByRole("button", { name: "Ir a pagar" }),
    );
    expect(assign).toHaveBeenCalledExactlyOnceWith(url);
  });

  it.each(["Cancelar", "{Escape}"])(
    "does not leave on %s, and it can be asked again",
    async (way) => {
      await upgrade();

      if (way === "Cancelar") {
        await userEvent.click(screen.getByRole("button", { name: way }));
      } else await userEvent.keyboard(way);

      expect(assign).not.toHaveBeenCalled();
      await vi.waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
      expect(button("Completo", "Pagar un mes")).toBeEnabled();
      // The keyboard goes on from the button it left.
      await vi.waitFor(() =>
        expect(button("Completo", "Pagar un mes")).toHaveFocus(),
      );
    },
  );

  it("adds up the price from the checkout, not from a plan read before", async () => {
    const dialog = await upgrade({ amount: 30, discount: 9.1 });

    expect(dialog).toHaveTextContent("PrecioS/ 39,10");
  });

  it("leaves the focus where the person moved it while it failed", async () => {
    const request = deferred<unknown>();
    api.checkout.mockReturnValue(request.promise);
    await renderBillingPage();
    await userEvent.click(button("Básico", "Pagar un mes"));
    const elsewhere = document.body.appendChild(
      document.createElement("input"),
    );
    elsewhere.focus();

    await act(async () => request.reject(apiError(503, "Sin pasarela")));

    expect(elsewhere).toHaveFocus();
    elsewhere.remove();
  });

  it("does not leave if the person already went to another screen", async () => {
    const request = deferred<unknown>();
    api.checkout.mockReturnValue(request.promise);
    await renderBillingPage();
    await userEvent.click(button("Básico", "Pagar un mes"));

    cleanup();
    await act(async () => request.resolve(answer()));

    expect(assign).not.toHaveBeenCalled();
  });
});
