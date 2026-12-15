import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FlagsProvider } from "@/app/portal/flags/FlagsProvider";
import { PeopleLayout } from "./PeopleLayout";

const getPeople = vi.hoisted(() => vi.fn());
vi.mock("@/app/(api)/generated", () => ({
  getPeople,
  useGetMePermissions: () => ({ data: ["members.read"], isLoading: false }),
  useGetOrganizationsById: () => ({ data: { name: "Central" } }),
}));

const replace = vi.fn();
let search = "";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
  usePathname: () => "/portal/n1/person",
  // a new object on every render, like Next does after each navigation
  useSearchParams: () => new URLSearchParams(search),
}));

describe("PeopleLayout", () => {
  afterEach(cleanup);

  beforeEach(() => {
    replace.mockClear();
    search = "";
  });

  it("does not navigate on mount nor on re-renders", () => {
    const { rerender } = render(
      <PeopleLayout nodeId="n1">
        <p>x</p>
      </PeopleLayout>,
    );
    rerender(
      <PeopleLayout nodeId="n1">
        <p>x</p>
      </PeopleLayout>,
    );
    expect(replace).not.toHaveBeenCalled();
  });

  it("puts the typed search in the url once", async () => {
    const user = userEvent.setup();
    render(
      <PeopleLayout nodeId="n1">
        <p>x</p>
      </PeopleLayout>,
    );
    await user.type(screen.getByPlaceholderText("Buscar por nombre"), "ana");
    await vi.waitFor(() =>
      expect(replace).toHaveBeenCalledWith("/portal/n1/person?search=ana"),
    );
    expect(replace).toHaveBeenCalledTimes(1);
  });

  it("offers to add a person", () => {
    render(
      <PeopleLayout nodeId="n1">
        <p>x</p>
      </PeopleLayout>,
    );

    const add = screen.getByRole("link", { name: "Agregar persona" });
    expect(add).toHaveAttribute("href", "/portal/n1/person/create");
    // The same pill with a plus as the other «Agregar» buttons (AddButton).
    expect(add).toHaveStyle({ borderRadius: "999px" });
    expect(within(add).getByTestId("AddIcon")).toBeInTheDocument();
  });

  it("filters by state through the url and keeps the search", async () => {
    const user = userEvent.setup();
    search = "search=ana";
    render(
      <PeopleLayout nodeId="n1">
        <p>x</p>
      </PeopleLayout>,
    );

    await user.click(screen.getByRole("button", { name: "Asistentes" }));

    expect(replace).toHaveBeenCalledWith(
      "/portal/n1/person?search=ana&estado=MEMBERSHIP_IN_PROGRESS",
    );
  });

  it("shows the state in the url as the selected filter and clears it with Todos", async () => {
    const user = userEvent.setup();
    search = "estado=MEMBER";
    render(
      <PeopleLayout nodeId="n1">
        <p>x</p>
      </PeopleLayout>,
    );

    expect(screen.getByRole("button", { name: "Miembros" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await user.click(screen.getByRole("button", { name: "Todos" }));

    expect(replace).toHaveBeenCalledWith("/portal/n1/person?");
  });

  it("exports the people with the filters of the url", async () => {
    URL.createObjectURL = vi.fn(() => "blob:local");
    URL.revokeObjectURL = vi.fn();
    const save = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => undefined);
    getPeople.mockResolvedValue({ content: [], totalPages: 1 });
    search = "search=ana&estado=MEMBER";
    render(
      <FlagsProvider values={{ release_excel_export: true }}>
        <PeopleLayout nodeId="n1">
          <p>x</p>
        </PeopleLayout>
      </FlagsProvider>,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Exportar a Excel" }),
    );

    await vi.waitFor(() => expect(save).toHaveBeenCalledOnce());
    expect(getPeople).toHaveBeenCalledWith(
      expect.objectContaining({ searchText: "ana", memberState: "MEMBER" }),
    );
    save.mockRestore();
  });
});
