import { act, cleanup, render, screen } from "@testing-library/react";
import { AxiosError, type AxiosResponse } from "axios";
import { Suspense } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import NodeDetails from "./page";

const node = vi.hoisted(() => ({
  current: { isLoading: true } as {
    data?: unknown;
    error?: unknown;
    isLoading: boolean;
  },
}));

const permissions = vi.hoisted(() => ({ held: [] as string[] }));

vi.mock("@/app/(api)/generated", () => ({
  useGetMeOrganizations: () => ({ data: [] }),
  useGetOrganizationsById: () => ({ ...node.current, mutate: vi.fn() }),
}));
vi.mock("@/app/(hooks)/usePermissions", () => ({
  usePermissions: () => ({
    can: (permission: string) => permissions.held.includes(permission),
  }),
}));

afterEach(() => {
  cleanup();
  permissions.held = [];
});

// The page reads its params with `React.use`, so it renders once the promise resolves.
const renderPage = () =>
  act(async () => {
    render(
      <Suspense>
        <NodeDetails params={Promise.resolve({ nodeId: "999" })} />
      </Suspense>,
    );
  });

describe("the details of a node", () => {
  it("shows the progress indicator while it loads", async () => {
    node.current = { isLoading: true };
    await renderPage();

    expect(await screen.findByRole("progressbar")).toBeInTheDocument();
  });

  it("says the node does not exist when the API answers 404", async () => {
    node.current = {
      isLoading: false,
      error: new AxiosError(
        "not found",
        "ERR_BAD_REQUEST",
        undefined,
        undefined,
        {
          status: 404,
        } as AxiosResponse,
      ),
    };
    await renderPage();

    expect(
      await screen.findByRole("heading", { name: "No encontrado" }),
    ).toBeInTheDocument();
  });

  describe("of a location", () => {
    const location = {
      isLoading: false,
      data: {
        id: "999",
        name: "Sede Central Antigua",
        address: "Av. Siempre Viva 123",
        type: "LOCATION",
      },
    };

    it("shows the data without «Guardar» to who cannot edit it", async () => {
      node.current = location;
      permissions.held = ["org.read", "events.read"];
      await renderPage();

      expect(
        await screen.findByRole("textbox", { name: "Nombre" }),
      ).toHaveValue("Sede Central Antigua");
      expect(
        screen.queryByRole("button", { name: /Guardar/i }),
      ).not.toBeInTheDocument();
    });

    it("offers «Guardar» to who can edit it", async () => {
      node.current = location;
      permissions.held = ["org.read", "org.update"];
      await renderPage();

      expect(
        await screen.findByRole("button", { name: /Guardar/i }),
      ).toBeInTheDocument();
    });
  });
});
