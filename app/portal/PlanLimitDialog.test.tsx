import { Dialog } from "@mui/material";
import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  waitForElementToBeRemoved,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { notifyPlanLimit, type PlanLimit } from "@/app/(api)/planLimit";
import { billingOf } from "./billing.test-utils";
import { FlagsProvider } from "./flags/FlagsProvider";
import { PlanLimitDialog } from "./PlanLimitDialog";

const route = vi.hoisted(() => ({ params: {} as Record<string, string> }));
vi.mock("next/navigation", () => ({ useParams: () => route.params }));

const api = vi.hoisted(() => ({
  billing: undefined as unknown,
  permissions: undefined as string[] | undefined,
  permissionsFailed: false,
  organizations: undefined as unknown,
  billingOf: "" as string,
  permissionsOf: "" as string,
}));
vi.mock("@/app/(api)/generated", () => ({
  useGetMeOrganizations: () => ({ data: api.organizations }),
  useGetOrganizationsByIdBilling: (id: string) => {
    api.billingOf = id;
    // Without a church there is nothing to read.
    return { data: id ? api.billing : undefined };
  },
  useGetMePermissions: (params: { organizationId: string }) => {
    api.permissionsOf = params.organizationId;
    return {
      data: api.permissions,
      isLoading: api.permissions === undefined && !api.permissionsFailed,
    };
  },
}));

const church = (id: string) => ({ id, type: "CHURCH" });
const NODES = [
  church("c1"),
  { id: "l1", type: "LOCATION", parentId: "c1" },
  { id: "g1", type: "GROUP", parentId: "l1" },
];

const ASK = "Pide a un administrador de tu iglesia que cambie de plan";
const PEOPLE: PlanLimit = {
  detail: "El plan Gratis incluye hasta 50 personas.",
  code: "limit.people",
};

beforeEach(() => {
  route.params = { nodeId: "c1" };
  api.billing = billingOf();
  api.permissions = ["billing.manage"];
  api.permissionsFailed = false;
  api.organizations = NODES;
  api.billingOf = "";
  api.permissionsOf = "";
});
afterEach(cleanup);

const renderDialog = (on = true) =>
  render(
    <FlagsProvider values={{ release_plans_and_payments: on }}>
      <label htmlFor="name">Nombre</label>
      <input id="name" />
      <PlanLimitDialog />
    </FlagsProvider>,
  );

const reach = (limit: PlanLimit = PEOPLE) => act(() => notifyPlanLimit(limit));

const dialog = () => screen.getByRole("dialog");

describe("PlanLimitDialog", () => {
  it.each([
    ["limit.people", "Plan Básico", "S/ 12 al mes o S/ 120 al año"],
    ["limit.locations", "Plan Completo", "S/ 34 al mes o S/ 340 al año"],
    ["feature.excel_export", "Plan Completo", "S/ 34 al mes o S/ 340 al año"],
  ])(
    "says why %s stopped the person and which plan solves it, with its price",
    (code, plan, price) => {
      renderDialog();

      reach({ detail: "El motivo de la API.", code });

      expect(dialog()).toHaveAccessibleDescription("El motivo de la API.");
      expect(dialog()).toHaveTextContent(plan);
      expect(dialog()).toHaveTextContent(price);
    },
  );

  it.each([undefined, "limit.unknown"])(
    "shows only the reason for the code %s",
    (code) => {
      renderDialog();

      reach({ detail: "El motivo de la API.", code });

      expect(dialog()).toHaveTextContent("El motivo de la API.");
      expect(dialog()).not.toHaveTextContent("al mes");
    },
  );

  it("shows the reason with no price while the billing is not there", () => {
    api.billing = undefined;
    renderDialog();

    reach();

    expect(dialog()).toHaveTextContent(PEOPLE.detail);
    expect(dialog()).not.toHaveTextContent("al mes");
  });

  // Each title is in planLimitTitle.test.ts.
  it("takes its title from what stopped the person", () => {
    renderDialog();

    reach({ detail: "El motivo de la API.", code: "feature.excel_export" });

    expect(dialog()).toHaveAccessibleName("Tu plan no incluye esta función");
  });

  it.each([
    ["a location", "l1"],
    ["a group", "g1"],
  ])("on %s asks about the plan of its church and leads there", (_, nodeId) => {
    route.params = { nodeId };
    renderDialog();

    reach();

    expect(screen.getByRole("link", { name: "Ver planes" })).toHaveAttribute(
      "href",
      "/portal/c1/billing",
    );
    expect(api.billingOf).toBe("c1");
    expect(api.permissionsOf).toBe("c1");
  });

  it("outside a node uses the only church of the person", () => {
    route.params = {};
    renderDialog();

    reach();

    expect(screen.getByRole("link", { name: "Ver planes" })).toHaveAttribute(
      "href",
      "/portal/c1/billing",
    );
  });

  it.each([
    ["has several churches", {}, [church("c1"), church("c2")]],
    ["has not loaded the churches yet", { nodeId: "l1" }, undefined],
  ])(
    "shows the reason with no link when the person %s",
    (_, params, organizations) => {
      route.params = params as Record<string, string>;
      api.organizations = organizations;
      renderDialog();

      reach();

      expect(dialog()).toHaveTextContent(PEOPLE.detail);
      expect(dialog()).not.toHaveTextContent(ASK);
      expect(screen.queryByRole("link")).not.toBeInTheDocument();
    },
  );

  it("tells who only has access to a part of the church to ask", () => {
    route.params = { nodeId: "l1" };
    api.organizations = [{ id: "l1", type: "LOCATION", parentId: "c1" }];
    renderDialog();

    reach();

    expect(dialog()).toHaveTextContent(ASK);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("does not show the plan of their church to who is joining another one", () => {
    route.params = {};
    renderDialog();

    reach({ ...PEOPLE, fromInvitation: true });

    expect(dialog()).toHaveTextContent(PEOPLE.detail);
    expect(dialog()).not.toHaveTextContent("al mes");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("hears a limit announced right after it mounts", () => {
    renderDialog();

    reach();

    expect(dialog()).toHaveTextContent(PEOPLE.detail);
  });

  it("leads who manages the billing to Plan y pagos, closing itself", async () => {
    renderDialog();
    reach();

    const link = screen.getByRole("link", { name: "Ver planes" });
    expect(link).toHaveAttribute("href", "/portal/c1/billing");
    expect(dialog()).not.toHaveTextContent(ASK);
    link.addEventListener("click", (event) => event.preventDefault());
    await userEvent.click(link);

    await waitForElementToBeRemoved(() => screen.queryByRole("dialog"));
  });

  it("tells who cannot manage the billing to ask, with no way to pay", () => {
    api.permissions = ["members.write"];
    renderDialog();

    reach();

    expect(dialog()).toHaveTextContent(PEOPLE.detail);
    expect(dialog()).toHaveTextContent(ASK);
    expect(
      screen.queryByRole("link", { name: "Ver planes" }),
    ).not.toBeInTheDocument();
  });

  it("shows neither the button nor the advice while the permissions load", () => {
    api.permissions = undefined;
    renderDialog();

    reach();

    expect(dialog()).toHaveTextContent(PEOPLE.detail);
    expect(dialog()).not.toHaveTextContent(ASK);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("does not tell who may be an administrator to ask when the permissions fail", () => {
    api.permissions = undefined;
    api.permissionsFailed = true;
    renderDialog();

    reach();

    expect(dialog()).toHaveTextContent(PEOPLE.detail);
    expect(dialog()).not.toHaveTextContent(ASK);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it.each(["Ahora no", "{Escape}"])(
    "closes with %s and leaves what was typed, with the focus back",
    async (how) => {
      const user = userEvent.setup();
      renderDialog();
      const input = screen.getByRole("textbox", { name: "Nombre" });
      await user.type(input, "Ana");

      reach();
      expect(dialog()).toContainElement(document.activeElement as HTMLElement);
      if (how === "{Escape}") await user.keyboard(how);
      else await user.click(screen.getByRole("button", { name: how }));

      await waitFor(() => expect(input).toHaveFocus());
      expect(input).toHaveValue("Ana");
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    },
  );

  it("returns the focus to a button that lost it while its request ran", async () => {
    const user = userEvent.setup();
    renderDialog();
    const input = screen.getByRole("textbox", { name: "Nombre" });
    await user.click(input);
    act(() => input.blur());

    reach();
    await user.keyboard("{Escape}");

    await waitFor(() => expect(input).toHaveFocus());
  });

  it("returns the focus to the button of another dialog that sent the request", async () => {
    const user = userEvent.setup();
    render(
      <FlagsProvider values={{ release_plans_and_payments: true }}>
        <Dialog open aria-label="Agregar visitante">
          <button type="button">Guardar</button>
        </Dialog>
        <PlanLimitDialog />
      </FlagsProvider>,
    );
    const button = screen.getByRole("button", { name: "Guardar" });
    await user.click(button);
    // It is disabled while it sends, and the other dialog takes the focus.
    act(() => button.blur());
    await waitFor(() => expect(document.body).not.toHaveFocus());

    reach();
    await user.keyboard("{Escape}");

    await waitFor(() => expect(button).toHaveFocus());
  });

  it("opens one dialog when two requests fail at once", () => {
    renderDialog();

    reach();
    reach({ detail: "Otro motivo.", code: "limit.locations" });

    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(dialog()).toHaveTextContent(PEOPLE.detail);
    expect(dialog()).not.toHaveTextContent("Otro motivo.");
  });

  it("opens again for the next limit once it was closed", async () => {
    renderDialog();
    reach();
    await userEvent.click(screen.getByRole("button", { name: "Ahora no" }));
    await waitForElementToBeRemoved(() => screen.queryByRole("dialog"));

    reach({ detail: "Otro motivo." });

    expect(dialog()).toHaveTextContent("Otro motivo.");
  });

  it("shows nothing while the flag is off", () => {
    renderDialog(false);

    reach();

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
