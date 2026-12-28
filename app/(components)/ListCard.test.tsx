import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { IconTile, ListCard, ListRow } from "./ListCard";

afterEach(cleanup);

describe("ListCard", () => {
  it("is a named list with a row per item", () => {
    render(
      <ListCard label="Grupos">
        <ListRow
          leading={<IconTile>i</IconTile>}
          primary="Jóvenes"
          secondary="Grupo"
          trailing={<span>12</span>}
        />
        <ListRow primary="Alabanza" />
      </ListCard>,
    );

    const list = screen.getByRole("list", { name: "Grupos" });
    const [first] = within(list).getAllByRole("listitem");
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    expect(first).toHaveTextContent("JóvenesGrupo12");
    expect(within(list).queryByRole("link")).not.toBeInTheDocument();
    expect(within(list).queryByRole("button")).not.toBeInTheDocument();
  });

  it("links a row without nesting its trailing control in the link", () => {
    render(
      <ListCard label="Grupos">
        <ListRow
          href="/portal/g1"
          primary="Jóvenes"
          trailing={<button type="button">Eliminar</button>}
        />
      </ListCard>,
    );

    const link = screen.getByRole("link", { name: "Jóvenes" });
    expect(link).toHaveAttribute("href", "/portal/g1");
    expect(within(link).queryByRole("button")).not.toBeInTheDocument();
  });

  it("acts on a row that has an action", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <ListCard label="Grupos">
        <ListRow primary="Jóvenes" onClick={onClick} />
      </ListCard>,
    );

    await user.click(screen.getByRole("button", { name: "Jóvenes" }));

    expect(onClick).toHaveBeenCalledOnce();
  });
});
