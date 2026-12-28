import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { EventDescriptionCard } from "./EventDescriptionCard";
import {
  EVENT,
  NODE,
  oneOff,
  putEventsById,
  resetCardTests,
  saveForAllEvents,
  series,
} from "./eventCard.test-utils";

vi.mock("@/app/(api)/generated", () => ({
  putEventsById: (...args: unknown[]) => putEventsById(...args),
}));

resetCardTests();

const TEXT = "Tres días de enseñanza sobre Romanos.";

const show = (event: EventResponse, canEdit = true) => {
  const showMessage = vi.fn();
  const onChanged = vi.fn();
  render(
    <SnackbarContext.Provider value={{ message: "", showMessage }}>
      <EventDescriptionCard
        nodeId={NODE}
        eventId={EVENT}
        event={event}
        canEdit={canEdit}
        onChanged={onChanged}
      />
    </SnackbarContext.Provider>,
  );
  return { showMessage, onChanged, user: userEvent.setup() };
};

const box = () => screen.getByRole("textbox", { name: "Descripción" });

const startEditing = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(
    screen.getByRole("button", { name: "Editar la descripción" }),
  );
};

const write = async (
  user: ReturnType<typeof userEvent.setup>,
  text: string,
) => {
  await user.clear(box());
  await user.type(box(), text);
};

describe("EventDescriptionCard", () => {
  it("names the description with its own title", () => {
    show({ ...oneOff, description: TEXT });

    const section = screen.getByRole("region", { name: "Descripción" });
    expect(
      screen.getByRole("heading", { name: "Descripción" }),
    ).toBeInTheDocument();
    expect(section).toHaveTextContent(TEXT);
  });

  it("only reads it for whoever cannot change the event", () => {
    show({ ...oneOff, description: TEXT }, false);

    expect(
      screen.getByRole("region", { name: "Descripción" }),
    ).toHaveTextContent(TEXT);
    expect(
      screen.queryByRole("button", { name: "Editar la descripción" }),
    ).toBeNull();
  });

  it("shows nothing to whoever cannot change an event without a description", () => {
    show(oneOff, false);

    expect(screen.queryByRole("region", { name: "Descripción" })).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Agregar descripción" }),
    ).toBeNull();
  });

  it("changes the text from the pencil, and reads the event again once saved", async () => {
    const { user, onChanged, showMessage } = show({
      ...oneOff,
      description: TEXT,
    });

    await startEditing(user);
    expect(box()).toHaveValue(TEXT);
    await write(user, "Nuevo texto");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(onChanged).toHaveBeenCalledOnce());
    expect(putEventsById.mock.calls[0]?.[1]).toMatchObject({
      description: "Nuevo texto",
      name: "Retiro",
      option: "THIS_EVENT",
    });
    expect(showMessage).toHaveBeenCalledWith("Evento actualizado.");
    expect(screen.queryByRole("textbox", { name: "Descripción" })).toBeNull();
  });

  it("goes back to reading without saving when the person cancels", async () => {
    const { user, onChanged } = show({ ...oneOff, description: TEXT });

    await startEditing(user);
    await write(user, "Algo que no se guarda");
    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(putEventsById).not.toHaveBeenCalled();
    expect(onChanged).not.toHaveBeenCalled();
    expect(
      screen.getByRole("region", { name: "Descripción" }),
    ).toHaveTextContent(TEXT);
  });

  it("does not save when the text did not change", async () => {
    const { user, onChanged } = show({ ...oneOff, description: TEXT });

    await startEditing(user);
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(screen.queryByRole("textbox", { name: "Descripción" })).toBeNull(),
    );
    expect(putEventsById).not.toHaveBeenCalled();
    expect(onChanged).not.toHaveBeenCalled();
  });

  it("offers to add a description when there is none, and saves it", async () => {
    const { user, onChanged } = show(oneOff);

    await user.click(
      screen.getByRole("button", { name: "Agregar descripción" }),
    );
    await user.type(box(), "Primera descripción");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(onChanged).toHaveBeenCalledOnce());
    expect(putEventsById.mock.calls[0]?.[1].description).toBe(
      "Primera descripción",
    );
  });

  it("asks which events of a series the change reaches", async () => {
    const { user, onChanged } = show({ ...series, description: TEXT });

    await startEditing(user);
    expect(
      screen.getByText("Se repite: al guardar eliges a cuáles eventos aplica."),
    ).toBeInTheDocument();
    await write(user, "Para toda la serie");
    await saveForAllEvents(user);

    await waitFor(() => expect(onChanged).toHaveBeenCalledOnce());
    expect(putEventsById.mock.calls[0]?.[1]).toMatchObject({
      description: "Para toda la serie",
      option: "ALL_EVENTS",
    });
  });

  it("explains why it could not save and stays open to try again", async () => {
    putEventsById.mockRejectedValue(new Error("boom"));
    const { user, showMessage, onChanged } = show({
      ...oneOff,
      description: TEXT,
    });

    await startEditing(user);
    await write(user, "Otro texto");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(showMessage).toHaveBeenCalledWith(
        "No se pudo guardar el evento. Intenta de nuevo.",
      ),
    );
    expect(onChanged).not.toHaveBeenCalled();
    expect(box()).toHaveValue("Otro texto");
  });
});

describe("EventDescriptionCard required fields", () => {
  it("has none: the description may be empty", async () => {
    const { user } = show({ ...oneOff, description: TEXT });
    await startEditing(user);

    expect(
      screen.getByRole("textbox", { name: "Descripción" }),
    ).not.toBeRequired();
    expect(screen.queryByText(/son obligatorios/)).not.toBeInTheDocument();
  });
});
