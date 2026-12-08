import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { CompleteEventCard } from "./CompleteEventCard";

const api = vi.hoisted(() => ({
  setup: undefined as { enabled: boolean } | undefined,
}));

vi.mock("@/app/(api)/generated", () => ({
  useGetEventsByIdRegistration: () => ({ data: api.setup }),
}));
vi.mock("./useRegistration", () => ({
  useRegistration: () => ({ setup: api.setup, save: vi.fn() }),
}));
vi.mock("./RegistrationSetupDialog", () => ({
  RegistrationSetupDialog: () => (
    <div role="dialog" aria-label="Inscripción del evento" />
  ),
}));
vi.mock("./QuickEventDialog", () => ({
  QuickEventDialog: ({
    field,
    saved,
  }: {
    field: string;
    saved: () => void;
  }) => (
    <div role="dialog" aria-label={`Agregar ${field}`}>
      <button onClick={saved}>Guardar</button>
    </div>
  ),
}));

beforeEach(() => {
  api.setup = { enabled: false };
  localStorage.clear();
});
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
  canSetUpRegistration = true,
}: {
  event?: EventResponse;
  canEdit?: boolean;
  canSetUpRegistration?: boolean;
} = {}) => {
  const onChanged = vi.fn();
  const view = render(
    <CompleteEventCard
      nodeId="n1"
      eventId="e1"
      event={event}
      canEdit={canEdit}
      canSetUpRegistration={canSetUpRegistration}
      onChanged={onChanged}
    />,
  );
  return { onChanged, view, user: userEvent.setup() };
};

const card = () => screen.getByRole("region", { name: "Completa tu evento" });

describe("CompleteEventCard", () => {
  it("lists what an event created with its basics still lacks, each with its button", () => {
    show();

    expect(card()).toHaveTextContent("0 de 3");
    expect(card()).toHaveTextContent("Lugar · Sin lugar");
    expect(card()).toHaveTextContent("Ponentes · Ninguno");
    expect(card()).toHaveTextContent("Inscripción · Apagada");
    expect(
      screen.getByRole("button", { name: "Agregar lugar" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Agregar ponentes" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Configurar inscripción" }),
    ).toBeInTheDocument();
  });

  it("shows what is done with its value and no button, and counts it", () => {
    show({
      event: {
        ...bare,
        address: "Av. Lima 123",
        speakers: [{ id: "s1", fullName: "Ana Mena" }],
      },
    });

    expect(card()).toHaveTextContent("2 de 3");
    expect(card()).toHaveTextContent("Lugar · Av. Lima 123");
    expect(card()).toHaveTextContent("Ponentes · 1");
    expect(screen.queryByRole("button", { name: "Agregar lugar" })).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Agregar ponentes" }),
    ).toBeNull();
    expect(within(card()).getAllByTitle("Listo")).toHaveLength(2);
  });

  it("does not count a place that is only spaces", () => {
    show({ event: { ...bare, address: "   " } });

    expect(card()).toHaveTextContent("Lugar · Sin lugar");
  });

  it("goes away when nothing is left", () => {
    api.setup = { enabled: true };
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

  it("only lists what the user may do", () => {
    show({ canEdit: false });
    expect(card()).not.toHaveTextContent("Lugar");
    expect(card()).not.toHaveTextContent("Ponentes");
    expect(card()).toHaveTextContent("Inscripción");
    cleanup();

    show({ canSetUpRegistration: false });
    expect(card()).toHaveTextContent("Lugar");
    expect(card()).not.toHaveTextContent("Inscripción");
    expect(card()).toHaveTextContent("0 de 2");
  });

  it("shows nothing for a user who may do none of it", () => {
    show({ canEdit: false, canSetUpRegistration: false });

    expect(
      screen.queryByRole("region", { name: "Completa tu evento" }),
    ).toBeNull();
  });

  it("does not list the registration until it knows whether it is on", () => {
    api.setup = undefined;
    show();

    expect(card()).toHaveTextContent("0 de 2");
    expect(card()).not.toHaveTextContent("Inscripción");
  });

  it("opens the small box of the place or of the speakers, and reads the event again once saved", async () => {
    const { user, onChanged } = show();

    await user.click(screen.getByRole("button", { name: "Agregar lugar" }));
    expect(
      screen.getByRole("dialog", { name: "Agregar place" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    expect(onChanged).toHaveBeenCalledOnce();
    expect(screen.queryByRole("dialog")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Agregar ponentes" }));
    expect(
      screen.getByRole("dialog", { name: "Agregar speakers" }),
    ).toBeInTheDocument();
  });

  it("sets up the registration with the dialog of its panel", async () => {
    const { user } = show();

    await user.click(
      screen.getByRole("button", { name: "Configurar inscripción" }),
    );

    expect(
      screen.getByRole("dialog", { name: "Inscripción del evento" }),
    ).toBeInTheDocument();
  });

  it("can be closed, and stays closed for that event in this browser", async () => {
    const { user, view } = show();

    await user.click(screen.getByRole("button", { name: "Cerrar la lista" }));
    expect(
      screen.queryByRole("region", { name: "Completa tu evento" }),
    ).toBeNull();
    view.unmount();

    show();
    expect(
      screen.queryByRole("region", { name: "Completa tu evento" }),
    ).toBeNull();
  });

  it("works without storage: it closes, and shows again the next time", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    const { user, view } = show();
    expect(card()).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Cerrar la lista" }));
    expect(
      screen.queryByRole("region", { name: "Completa tu evento" }),
    ).toBeNull();
    view.unmount();

    show();
    expect(card()).toBeInTheDocument();
    vi.restoreAllMocks();
  });
});
