import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EventHero } from "./EventHero";

afterEach(cleanup);

const event: EventResponse = {
  id: "e1",
  title: "Congreso Avivamiento 2026",
  start: new Date(2026, 10, 13, 9, 0),
  end: new Date(2026, 10, 15, 20, 0),
  address: "Sede Central, Lima",
};

const setup = (props: Partial<React.ComponentProps<typeof EventHero>> = {}) => {
  const onEdit = vi.fn();
  const onEditDate = vi.fn();
  const onEditHours = vi.fn();
  const onEditPlace = vi.fn();
  const onEditTitle = vi.fn();
  const onDelete = vi.fn();
  render(
    <EventHero
      event={event}
      generalAccess="ANYONE_WITH_LINK"
      canEdit
      canDelete
      onEdit={onEdit}
      onEditDate={onEditDate}
      onEditHours={onEditHours}
      onEditPlace={onEditPlace}
      onEditTitle={onEditTitle}
      onDelete={onDelete}
      share={<button type="button">Compartir</button>}
      {...props}
    />,
  );
  return {
    onEdit,
    onEditDate,
    onEditHours,
    onEditPlace,
    onEditTitle,
    onDelete,
    user: userEvent.setup(),
  };
};

describe("EventHero", () => {
  it("shows the name, who can open it, when and where", () => {
    setup();

    expect(
      screen.getByRole("heading", { name: "Congreso Avivamiento 2026" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Público: cualquiera con el enlace"),
    ).toBeInTheDocument();
    expect(screen.getByText("vie 13 nov a dom 15 nov")).toBeInTheDocument();
    expect(screen.getByText("09:00 a 20:00")).toBeInTheDocument();
    expect(screen.getByText("Sede Central, Lima")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Compartir" }),
    ).toBeInTheDocument();
  });

  it("tells whether it is an event or a course, without letting it be changed", async () => {
    setup();
    expect(screen.getByText("Evento")).toBeInTheDocument();
    cleanup();

    const { onEdit, user } = setup({ event: { ...event, isACourse: true } });
    await user.click(screen.getByText("Curso"));

    expect(screen.queryByText("Evento")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Curso" })).toBeNull();
    expect(onEdit).not.toHaveBeenCalled();
  });

  it("changes the name from the title, which hands over its own element", async () => {
    const { onEdit, onEditTitle, user } = setup();

    await user.click(
      screen.getByRole("button", { name: "Congreso Avivamiento 2026" }),
    );

    expect(onEditTitle).toHaveBeenCalledOnce();
    expect(onEditTitle.mock.calls[0]?.[0]).toBe(
      screen.getByRole("button", { name: "Congreso Avivamiento 2026" }),
    );
    expect(onEdit).not.toHaveBeenCalled();
  });

  it("shows the name as plain text to who cannot edit", () => {
    setup({ canEdit: false });

    expect(
      screen.getByRole("heading", { name: "Congreso Avivamiento 2026" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Congreso Avivamiento 2026" }),
    ).toBeNull();
  });

  it("edits from the button, and changes the day, the hours and the place from their own chips", async () => {
    const { onEdit, onEditDate, onEditHours, onEditPlace, user } = setup();

    await user.click(screen.getByRole("button", { name: "Editar" }));

    await user.click(screen.getByText("Sede Central, Lima"));
    expect(onEditPlace).toHaveBeenCalledOnce();
    expect(onEditPlace.mock.calls[0]?.[0]).toBe(
      screen.getByText("Sede Central, Lima").closest(".MuiChip-root"),
    );

    await user.click(screen.getByText("vie 13 nov a dom 15 nov"));
    expect(onEditDate).toHaveBeenCalledOnce();
    expect(onEditDate.mock.calls[0]?.[0]).toBe(
      screen.getByText("vie 13 nov a dom 15 nov").closest(".MuiChip-root"),
    );

    await user.click(screen.getByText("09:00 a 20:00"));
    expect(onEditHours).toHaveBeenCalledOnce();
    expect(onEditHours.mock.calls[0]?.[0]).toBe(
      screen.getByText("09:00 a 20:00").closest(".MuiChip-root"),
    );
    expect(onEdit).toHaveBeenCalledOnce();
  });

  it("marks the chips that open a card with a pencil, without changing their name", () => {
    setup();

    for (const name of [
      "vie 13 nov a dom 15 nov",
      "09:00 a 20:00",
      "Sede Central, Lima",
    ]) {
      const chip = screen.getByRole("button", { name });
      expect(within(chip).getByTestId("EditOutlinedIcon")).toBeInTheDocument();
    }
  });

  it("shows no pencil on the chips to who cannot edit", () => {
    setup({ canEdit: false });

    expect(screen.queryByTestId("EditOutlinedIcon")).toBeNull();
  });

  it("deletes from the menu of more actions", async () => {
    const { onDelete, user } = setup();

    await user.click(screen.getByRole("button", { name: "Más acciones" }));
    await user.click(await screen.findByRole("menuitem", { name: "Eliminar" }));

    expect(onDelete).toHaveBeenCalledOnce();
  });

  it("offers no edit or delete to someone who cannot", () => {
    setup({ canEdit: false, canDelete: false, generalAccess: undefined });

    expect(screen.queryByRole("button", { name: "Editar" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Más acciones" })).toBeNull();
    expect(screen.queryByText("Público: cualquiera con el enlace")).toBeNull();
    expect(screen.getByText("vie 13 nov a dom 15 nov")).toBeInTheDocument();
  });

  it("says the hours of an event of one day", () => {
    setup({
      event: {
        ...event,
        start: new Date(2026, 10, 13, 9, 0),
        end: new Date(2026, 10, 13, 11, 30),
      },
    });

    expect(screen.getByText("vie 13 nov")).toBeInTheDocument();
    expect(screen.getByText("09:00 a 11:30")).toBeInTheDocument();
  });
});
