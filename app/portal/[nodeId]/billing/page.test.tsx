import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { churchBilling, renderBillingPage } from "./page.test-utils";

const api = vi.hoisted(() => ({
  read: {} as { data?: unknown; error?: unknown; isLoading?: boolean },
  permissions: undefined as string[] | undefined,
  permissionsAskedOf: [] as string[],
  sync: vi.fn(),
  invoices: vi.fn(),
  checkout: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(globalThis.location.search),
}));
vi.mock("@/app/(api)/generated", () => ({
  useGetOrganizationsByIdBilling: () => ({ ...api.read, mutate: vi.fn() }),
  useGetMePermissions: (
    { organizationId }: { organizationId: string },
    { swr }: { swr: { enabled: boolean } },
  ) => {
    if (swr.enabled) api.permissionsAskedOf.push(organizationId);
    return { data: api.permissions };
  },
  usePostOrganizationsByIdBillingCheckout: () => ({ trigger: api.checkout }),
  postOrganizationsByIdBillingSync: api.sync,
  getOrganizationsByIdBillingInvoices: api.invoices,
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  api.permissions = undefined;
  api.permissionsAskedOf = [];
  globalThis.history.replaceState(null, "", "/");
});

const trial = {
  data: {
    churchId: "c1",
    plan: "COMPLETE",
    status: "TRIAL",
    daysLeft: 12,
    plans: [{ plan: "COMPLETE", name: "Completo" }],
    features: [{ feature: "EXCEL_EXPORT", name: "Excel", included: true }],
  },
};
const notice = "Estás probando el plan Completo: te quedan 12 días.";
const payButtons = () =>
  screen.queryAllByRole("button", { name: /un (mes|año)/ });

describe("Plan y pagos page", () => {
  it("shows the plan when the flag is on", async () => {
    api.read = {
      data: {
        plan: "FREE",
        people: 3,
        locations: 1,
        currency: "PEN",
        plans: [],
      },
    };
    await renderBillingPage();

    expect(
      screen.getByRole("heading", { name: "Plan y pagos" }),
    ).toBeInTheDocument();
  });

  it("tells about the trial with the flag on", async () => {
    api.read = trial;
    await renderBillingPage();

    expect(screen.getByText(notice)).toBeInTheDocument();
  });

  it("is not found while the flag is off, trial or not", async () => {
    api.read = trial;
    globalThis.history.replaceState(null, "", "/?pago=completado");
    api.permissions = ["billing.manage"];
    await renderBillingPage({ on: false });

    expect(screen.getByText("Página no encontrada")).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Plan y pagos" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(notice)).not.toBeInTheDocument();
    expect(screen.queryByText("Tu iglesia puede usar")).not.toBeInTheDocument();
    expect(api.sync).not.toHaveBeenCalled();
    expect(api.invoices).not.toHaveBeenCalled();
    expect(api.checkout).not.toHaveBeenCalled();
    expect(api.permissionsAskedOf).toEqual([]);
  });

  it("shows a loading state", async () => {
    api.read = { isLoading: true };
    await renderBillingPage();

    expect(screen.getByRole("progressbar")).toBeInTheDocument();
  });

  it("shows the error with a retry when the read fails", async () => {
    api.read = { error: new Error("500") };
    await renderBillingPage();

    expect(
      screen.getByRole("button", { name: "Reintentar" }),
    ).toBeInTheDocument();
  });

  it("offers to pay to whoever manages the payments of the church, opened from another node", async () => {
    api.read = { data: churchBilling() };
    api.permissions = ["billing.manage"];
    await renderBillingPage({ nodeId: "group-1" });

    expect(payButtons()).toHaveLength(4);
    expect(new Set(api.permissionsAskedOf)).toEqual(new Set(["c1"]));
  });

  it.each([
    ["without the permission", ["org.read"]],
    ["while the permissions load or fail", undefined],
  ])("offers no payment %s, nor asks about one", async (_, permissions) => {
    globalThis.history.replaceState(null, "", "/?pago=completado");
    api.read = { data: churchBilling() };
    api.permissions = permissions;
    await renderBillingPage();

    expect(screen.getByRole("heading", { name: "Básico" })).toBeVisible();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(api.sync).not.toHaveBeenCalled();
  });
});
