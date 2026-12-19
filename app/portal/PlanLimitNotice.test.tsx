import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { notifyPlanLimit } from "@/app/(api)/planLimit";
import { FlagsProvider } from "./flags/FlagsProvider";
import { PlanLimitNotice } from "./PlanLimitNotice";

const route = vi.hoisted(() => ({ params: {} as Record<string, string> }));
vi.mock("next/navigation", () => ({ useParams: () => route.params }));

afterEach(() => {
  cleanup();
  route.params = {};
});

const renderNotice = (on: boolean) =>
  render(
    <FlagsProvider values={{ release_plans_and_payments: on }}>
      <PlanLimitNotice />
    </FlagsProvider>,
  );

const reach = (detail = "El plan Gratis incluye 50 personas.") =>
  act(() => notifyPlanLimit({ detail }));

describe("PlanLimitNotice", () => {
  it("shows what the API said and leads to Plan y pagos of the node", () => {
    route.params = { nodeId: "c1" };
    renderNotice(true);

    reach();

    expect(screen.getByRole("alert")).toHaveTextContent(
      "El plan Gratis incluye 50 personas.",
    );
    expect(screen.getByRole("link", { name: "Ver planes" })).toHaveAttribute(
      "href",
      "/portal/c1/billing",
    );
  });

  it("shows the message with no link on a screen that is not of a node", () => {
    renderNotice(true);

    reach("El plan Gratis incluye 1 sede.");

    expect(screen.getByRole("alert")).toHaveTextContent("1 sede");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("goes away when the person closes it", async () => {
    renderNotice(true);
    reach();

    await userEvent.click(screen.getByRole("button", { name: "Cerrar" }));

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows nothing while the flag is off", () => {
    route.params = { nodeId: "c1" };
    renderNotice(false);

    reach();

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows nothing until a limit is reached", () => {
    renderNotice(true);

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
