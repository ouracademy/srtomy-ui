import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { CompleteEventCard } from "./CompleteEventCard";

afterEach(cleanup);

const bare: EventResponse = {
  id: "e1",
  title: "Culto",
  start: new Date(2026, 1, 2, 15, 0),
  end: new Date(2026, 1, 2, 17, 0),
};

const show = ({
  event = bare,
  canEdit = true,
  editing = false,
}: {
  event?: EventResponse;
  canEdit?: boolean;
  editing?: boolean;
} = {}) => {
  const onEdit = vi.fn();
  const view = render(
    <CompleteEventCard
      event={event}
      canEdit={canEdit}
      editing={editing}
      onEdit={onEdit}
    />,
  );
  return { onEdit, view, user: userEvent.setup() };
};

const card = () => screen.getByRole("region", { name: "Completa tu evento" });

describe("CompleteEventCard", () => {
  it("lists what an event created with its basics still lacks, each with its button", () => {
    show();

    expect(card()).toHaveTextContent("0 de 2");
    expect(card()).toHaveTextContent("Lugar · Sin lugar");
    expect(card()).toHaveTextContent("Ponentes · Ninguno");
    expect(card()).not.toHaveTextContent("Inscripción");
    expect(
      screen.getByRole("button", { name: "Agregar lugar" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Agregar ponentes" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Configurar inscripción" }),
    ).toBeNull();
  });

  it("shows what is done with its value and no button, and counts it", () => {
    show({ event: { ...bare, address: "Av. Lima 123" } });

    expect(card()).toHaveTextContent("1 de 2");
    expect(card()).toHaveTextContent("Lugar · Av. Lima 123");
    expect(card()).toHaveTextContent("Ponentes · Ninguno");
    expect(screen.queryByRole("button", { name: "Agregar lugar" })).toBeNull();
    expect(
      screen.getByRole("button", { name: "Agregar ponentes" }),
    ).toBeInTheDocument();
    expect(within(card()).getAllByTitle("Listo")).toHaveLength(1);
  });

  it("does not count a place that is only spaces", () => {
    show({ event: { ...bare, address: "   " } });

    expect(card()).toHaveTextContent("Lugar · Sin lugar");
  });

  it("goes away when nothing is left", () => {
    show({
      event: {
        ...bare,
        address: "Av. Lima 123",
        speakers: [{ id: "s1", fullName: "Ana Mena" }],
      },
    });

    expect(
      screen.queryByRole("region", { name: "Completa tu evento" }),
    ).toBeNull();
  });

  it("is not shown while the screen is already edited", () => {
    show({ editing: true });

    expect(
      screen.queryByRole("region", { name: "Completa tu evento" }),
    ).toBeNull();
  });

  it("cannot be closed", () => {
    show();

    expect(
      screen.queryByRole("button", { name: "Cerrar la lista" }),
    ).toBeNull();
  });

  it("shows nothing for a user who may not change the event", () => {
    show({ canEdit: false });

    expect(
      screen.queryByRole("region", { name: "Completa tu evento" }),
    ).toBeNull();
  });

  it("starts editing with the focus on the place or on the speakers", async () => {
    const { user, onEdit } = show();

    await user.click(screen.getByRole("button", { name: "Agregar lugar" }));
    expect(onEdit).toHaveBeenLastCalledWith("address");

    await user.click(screen.getByRole("button", { name: "Agregar ponentes" }));
    expect(onEdit).toHaveBeenLastCalledWith("speakers");
  });
});
