import { act, screen, waitFor } from "@testing-library/react";
import { TextFieldElement, useFormContext } from "react-hook-form-mui";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  oneOff,
  putEventsById,
  renderEditor,
  resetEditorTests,
  saveForAllEvents,
  series,
} from "./eventEditor.test-utils";
import type { EventEditorState } from "./EventEditor";

vi.mock("@/app/(api)/generated", () => ({
  putEventsById: (...args: unknown[]) => putEventsById(...args),
}));

resetEditorTests();

// Sets the event to stop repeating, the way the card of the date does.
const StopRepeating = () => {
  const { setValue } = useFormContext();
  return (
    <button
      type="button"
      onClick={() => setValue("recurrence.frequency", "NONE")}
    >
      Dejar de repetir
    </button>
  );
};

const screenOf = (editor: EventEditorState) => (
  <>
    <button type="button" onClick={() => editor.start()}>
      Editar
    </button>
    <button type="button" onClick={() => editor.start("address")}>
      Agregar lugar
    </button>
    {editor.actions}
    {editor.editing && (
      <>
        <TextFieldElement name="name" label="Nombre" />
        <TextFieldElement name="address" label="Lugar" />
        <StopRepeating />
      </>
    )}
  </>
);

const edit = async (user: ReturnType<typeof renderEditor>["user"]) => {
  // The dialog that was just closed may still hide the screen for a moment.
  await user.click(await screen.findByRole("button", { name: "Editar" }));
};

const rename = async (
  user: ReturnType<typeof renderEditor>["user"],
  name: string,
) => {
  const field = screen.getByRole("textbox", { name: "Nombre" });
  await user.clear(field);
  await user.type(field, name);
};

describe("EventEditor", () => {
  it("says, while editing and not before, that the people signed up get an email", async () => {
    const { user } = renderEditor(oneOff, screenOf);

    expect(screen.queryByRole("note")).toBeNull();
    await edit(user);

    expect(screen.getByRole("note")).toHaveTextContent(
      "Estás editando. Las personas inscritas recibirán un correo si cambia la fecha, la hora, el nombre, el lugar o los ponentes.",
    );
  });

  it("puts the focus on the name, or on the field that was asked for", async () => {
    const { user } = renderEditor(oneOff, screenOf);

    await edit(user);
    expect(screen.getByRole("textbox", { name: "Nombre" })).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    await user.click(screen.getByRole("button", { name: "Agregar lugar" }));
    expect(screen.getByRole("textbox", { name: "Lugar" })).toHaveFocus();
  });

  it("saves everything that changed at once, for this event only when it does not repeat", async () => {
    const { user, onSaved, showMessage } = renderEditor(oneOff, screenOf);

    await edit(user);
    await rename(user, "Retiro de jóvenes");
    await user.type(screen.getByRole("textbox", { name: "Lugar" }), "Sede");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
    expect(putEventsById).toHaveBeenCalledOnce();
    expect(putEventsById.mock.calls[0]?.[1]).toMatchObject({
      name: "Retiro de jóvenes",
      address: "Sede",
      option: "THIS_EVENT",
    });
    expect(showMessage).toHaveBeenCalledWith("Evento actualizado.");
    expect(screen.queryByRole("note")).toBeNull();
  });

  it("leaves the edit mode without saving when nothing changed", async () => {
    const { user, onSaved } = renderEditor(oneOff, screenOf);

    await edit(user);
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(screen.queryByRole("note")).toBeNull());
    expect(putEventsById).not.toHaveBeenCalled();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("does not save an event without a name, and says so", async () => {
    const { user, showMessage } = renderEditor(oneOff, screenOf);

    await edit(user);
    await user.clear(screen.getByRole("textbox", { name: "Nombre" }));
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(showMessage).toHaveBeenCalledWith("Por favor ingrese el título"),
    );
    expect(putEventsById).not.toHaveBeenCalled();
    expect(screen.getByRole("note")).toBeInTheDocument();
  });

  it("explains why it could not save and stays in the edit mode", async () => {
    putEventsById.mockRejectedValue(new Error("boom"));
    const { user, showMessage, onSaved } = renderEditor(oneOff, screenOf);

    await edit(user);
    await rename(user, "Otro nombre");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(showMessage).toHaveBeenCalledWith(
        "No se pudo guardar el evento. Intenta de nuevo.",
      ),
    );
    expect(onSaved).not.toHaveBeenCalled();
    expect(screen.getByRole("textbox", { name: "Nombre" })).toHaveValue(
      "Otro nombre",
    );
  });

  it("asks which events of a series the change reaches, and sends one request", async () => {
    const { user, onSaved } = renderEditor(series, screenOf);

    await edit(user);
    await rename(user, "Otro nombre");
    await saveForAllEvents(user);

    await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
    expect(putEventsById).toHaveBeenCalledOnce();
    expect(putEventsById.mock.calls[0]?.[1].option).toBe("ALL_EVENTS");
  });

  it("does not save a series when the person cancels which events it reaches", async () => {
    const { user, onSaved } = renderEditor(series, screenOf);

    await edit(user);
    await rename(user, "Otro nombre");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(putEventsById).not.toHaveBeenCalled();
    expect(onSaved).not.toHaveBeenCalled();
    expect(screen.getByRole("note")).toBeInTheDocument();
  });

  it("does not stop a series by editing it, and tells how", async () => {
    const { user, showMessage } = renderEditor(series, screenOf);

    await edit(user);
    await user.click(screen.getByRole("button", { name: "Dejar de repetir" }));
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(showMessage).toHaveBeenCalledWith(
        'Para que el evento deje de repetirse, elimina "Este y los eventos siguientes".',
      ),
    );
    expect(putEventsById).not.toHaveBeenCalled();
  });
});

describe("EventEditor, leaving with changes", () => {
  it("cancels at once when nothing changed", async () => {
    const { user } = renderEditor(oneOff, screenOf);

    await edit(user);
    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(screen.queryByRole("note")).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("asks before throwing away what was changed, and can go on editing", async () => {
    const { user } = renderEditor(oneOff, screenOf);

    await edit(user);
    await rename(user, "Otro nombre");
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(
      screen.getByRole("dialog", { name: "¿Descartar los cambios?" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Seguir editando" }));
    expect(await screen.findByRole("textbox", { name: "Nombre" })).toHaveValue(
      "Otro nombre",
    );
  });

  it("throws the changes away when the person says so, and starts again from the event", async () => {
    const { user } = renderEditor(oneOff, screenOf);

    await edit(user);
    await rename(user, "Otro nombre");
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    await user.click(screen.getByRole("button", { name: "Descartar" }));

    expect(screen.queryByRole("note")).toBeNull();
    expect(putEventsById).not.toHaveBeenCalled();
    await edit(user);
    expect(screen.getByRole("textbox", { name: "Nombre" })).toHaveValue(
      "Retiro",
    );
  });

  it("warns before closing the page only while there are changes", async () => {
    const { user } = renderEditor(oneOff, screenOf);
    const leave = () => {
      const closing = new Event("beforeunload", { cancelable: true });
      act(() => {
        window.dispatchEvent(closing);
      });
      return closing.defaultPrevented;
    };

    await edit(user);
    expect(leave()).toBe(false);

    await rename(user, "Otro nombre");
    expect(leave()).toBe(true);
  });
});

describe("EventEditor on a wide screen", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("gives the buttons to the header and keeps only the note at the bottom", async () => {
    vi.stubGlobal(
      "matchMedia",
      (query: string): MediaQueryList =>
        ({
          matches: true,
          media: query,
          addEventListener: () => undefined,
          removeEventListener: () => undefined,
          addListener: () => undefined,
          removeListener: () => undefined,
          dispatchEvent: () => false,
          onchange: null,
        }) as MediaQueryList,
    );
    const { user } = renderEditor(oneOff, (editor) => (
      <>
        <button type="button" onClick={() => editor.start()}>
          Editar
        </button>
        <header>{editor.actions}</header>
      </>
    ));

    await user.click(screen.getByRole("button", { name: "Editar" }));

    const buttons = screen.getAllByRole("button", { name: "Guardar" });
    expect(buttons).toHaveLength(1);
    expect(buttons[0]?.closest("header")).not.toBeNull();
    expect(screen.getByRole("note")).toBeInTheDocument();
  });
});
