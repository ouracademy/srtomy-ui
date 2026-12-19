import { act, cleanup, render, screen } from "@testing-library/react";
import { Suspense } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FlagsProvider } from "@/app/portal/flags/FlagsProvider";
import BillingPage from "./page";

const read = vi.hoisted(() => ({
  state: {} as { data?: unknown; error?: unknown; isLoading?: boolean },
}));
vi.mock("@/app/(api)/generated", () => ({
  useGetOrganizationsByIdBilling: () => read.state,
}));

afterEach(cleanup);

const renderPage = async (on: boolean) => {
  const params = Promise.resolve({ nodeId: "c1" });
  await act(async () => {
    render(
      <FlagsProvider values={{ release_plans_and_payments: on }}>
        <Suspense fallback={null}>
          <BillingPage params={params} />
        </Suspense>
      </FlagsProvider>,
    );
    await params;
  });
};

describe("Plan y pagos page", () => {
  it("shows the plan when the flag is on", async () => {
    read.state = {
      data: {
        plan: "FREE",
        people: 3,
        locations: 1,
        currency: "PEN",
        plans: [],
      },
    };
    await renderPage(true);

    expect(
      screen.getByRole("heading", { name: "Plan y pagos" }),
    ).toBeInTheDocument();
  });

  it("is not found while the flag is off", async () => {
    read.state = { data: { plan: "FREE", plans: [] } };
    await renderPage(false);

    expect(screen.getByText("Página no encontrada")).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Plan y pagos" }),
    ).not.toBeInTheDocument();
  });

  it("shows a loading state", async () => {
    read.state = { isLoading: true };
    await renderPage(true);

    expect(screen.getByRole("progressbar")).toBeInTheDocument();
  });

  it("shows the error with a retry when the read fails", async () => {
    read.state = { error: new Error("500") };
    await renderPage(true);

    expect(
      screen.getByRole("button", { name: "Reintentar" }),
    ).toBeInTheDocument();
  });
});
