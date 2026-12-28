import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
  cleanup,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EventForm, EventDetailFormData } from "./EventForm";
import { noRecurrence } from "@/app/(components)/recurrence";
import { noRegistration } from "@/app/(components)/registration";

const api = vi.hoisted(() => ({ address: undefined as string | undefined }));

vi.mock("@/app/(api)/generated", () => ({
  useGetOrganizationsById: () => ({
    data: api.address ? { address: api.address } : undefined,
  }),
  useGetPeople: () => ({ data: undefined }),
}));

afterEach(() => {
  cleanup();
  api.address = undefined;
});

const initialValues: EventDetailFormData = {
  name: "",
  date: new Date(2026, 9, 23, 17, 9),
  endDate: new Date(2026, 9, 23, 17, 9),
  startTime: new Date(2026, 9, 23, 17, 9),
  endTime: new Date(2026, 9, 23, 18, 9),
  address: "",
  description: "",
  recurrence: noRecurrence(),
  type: 0,
  speakers: [],
  registration: noRegistration(),
};

// An editable form of a new event unless the props say otherwise.
const renderWith = (props: Partial<ComponentProps<typeof EventForm>> = {}) =>
  render(
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <EventForm
        nodeId="11111111-1111-1111-1111-111111111111"
        initialValues={initialValues}
        submit={vi.fn()}
        editable
        {...props}
      />
    </LocalizationProvider>,
  );

const renderForm = (
  submit: (values: EventDetailFormData) => void,
  showRegistration = false,
  values: EventDetailFormData = initialValues,
) => renderWith({ submit, showRegistration, initialValues: values });

describe("EventForm", () => {
  it("saves the end time the user changes in the end time picker", async () => {
    const submit = vi.fn();
    renderForm(submit);

    fireEvent.change(screen.getByPlaceholderText("Agregar título"), {
      target: { value: "Retiro" },
    });

    // Two time pickers render "Hours" sections: [0] start, [1] end.
    const endHours = screen.getAllByRole("spinbutton", { name: "Hours" })[1];
    if (!endHours) throw new Error("end time picker is not rendered");
    expect(endHours).toHaveTextContent("06");

    fireEvent.click(endHours);
    fireEvent.keyDown(endHours, { key: "ArrowUp" });
    expect(endHours).toHaveTextContent("07");

    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(submit).toHaveBeenCalledOnce());
    const values = submit.mock.calls[0]?.[0];
    expect(values?.endTime.getHours()).toBe(19);
    expect(values?.startTime.getHours()).toBe(17);
  });

  it("saves the event as a course when Curso is chosen", async () => {
    const submit = vi.fn();
    renderForm(submit);

    fireEvent.change(screen.getByPlaceholderText("Agregar título"), {
      target: { value: "Discipulado" },
    });
    fireEvent.click(screen.getByRole("checkbox", { name: "Curso" }));
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(submit).toHaveBeenCalledOnce());
    expect(submit.mock.calls[0]?.[0]?.type).toBe(1);
  });

  it("saves how the event repeats", async () => {
    const user = userEvent.setup();
    const submit = vi.fn();
    renderForm(submit);

    await user.type(screen.getByPlaceholderText("Agregar título"), "Servicio");
    await user.click(screen.getByRole("combobox", { name: "Se repite" }));
    await user.click(screen.getByRole("option", { name: "Todos los días" }));
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(submit).toHaveBeenCalledOnce());
    expect(submit.mock.calls[0]?.[0]?.recurrence).toMatchObject({
      frequency: "DAILY",
      interval: 1,
      endType: "NEVER",
    });
  });

  it("does not save a weekly event without a weekday", async () => {
    const user = userEvent.setup();
    const submit = vi.fn();
    renderForm(submit);

    await user.type(screen.getByPlaceholderText("Agregar título"), "Servicio");
    await user.click(screen.getByRole("combobox", { name: "Se repite" }));
    await user.click(screen.getByRole("option", { name: "Personalizar…" }));
    // The weekday of the event is selected; clear it.
    await user.click(screen.getByText("V"));
    await user.click(screen.getByRole("button", { name: "Listo" }));

    expect(
      await screen.findByText("Elige al menos un día de la semana"),
    ).toBeInTheDocument();
    expect(submit).not.toHaveBeenCalled();
  });

  it("only describes the repetition when the form is not editable", () => {
    renderWith({
      initialValues: {
        ...initialValues,
        recurrence: { ...noRecurrence(), frequency: "DAILY" },
      },
      editable: false,
    });

    expect(screen.getByLabelText("Repetición")).toHaveTextContent(
      "Todos los días",
    );
    expect(
      screen.queryByRole("combobox", { name: "Se repite" }),
    ).not.toBeInTheDocument();
  });

  it("does not offer registration on an event of its own: it is set up from its screen", () => {
    renderForm(vi.fn(), true);

    expect(
      screen.queryByRole("switch", { name: "Pedir inscripción" }),
    ).toBeNull();
    expect(screen.queryByText("Inscripción", { selector: "p" })).toBeNull();
  });

  it("asks only for the basics of a new event: no place and no speakers", async () => {
    const user = userEvent.setup();
    const submit = vi.fn();
    renderWith({ basic: true, submit });

    expect(screen.getByPlaceholderText("Agregar título")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Curso" })).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText("Agregar descripción"),
    ).toBeInTheDocument();
    expect(screen.queryByPlaceholderText(/Agregar lugar/)).toBeNull();
    expect(screen.queryByPlaceholderText(/Agregar ponente/)).toBeNull();
    expect(screen.queryByText("Dónde y quién", { selector: "p" })).toBeNull();

    await user.type(screen.getByPlaceholderText("Agregar título"), "Culto");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(submit).toHaveBeenCalledOnce());
    expect(submit.mock.calls[0]?.[0]).toMatchObject({
      name: "Culto",
      address: "",
      speakers: [],
    });
  });

  it("asks for the day a new event ends only when it ends another day", async () => {
    const user = userEvent.setup();
    const submit = vi.fn();
    renderWith({ basic: true, submit });

    expect(screen.queryByRole("group", { name: "Hasta" })).toBeNull();
    expect(
      screen.getByRole("combobox", { name: "Se repite" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Termina otro día" }));

    expect(screen.getByRole("group", { name: "Hasta" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Termina otro día" }),
    ).toBeNull();

    await user.type(screen.getByPlaceholderText("Agregar título"), "Retiro");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(submit).toHaveBeenCalledOnce());
  });

  it("shows the day a new event ends when it already lasts days, and does not offer to repeat it", () => {
    renderWith({
      basic: true,
      initialValues: {
        ...initialValues,
        endDate: new Date(2026, 9, 25, 17, 9),
      },
    });

    expect(screen.getByRole("group", { name: "Hasta" })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Termina otro día" }),
    ).toBeNull();
    expect(
      screen.queryByRole("combobox", { name: "Se repite" }),
    ).not.toBeInTheDocument();
  });

  it("sends the day an event of several days ends", async () => {
    const user = userEvent.setup();
    const submit = vi.fn();
    renderForm(submit, false, {
      ...initialValues,
      name: "Congreso",
      endDate: new Date(2026, 9, 25, 17, 9),
    });

    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(submit).toHaveBeenCalledOnce());
    expect(submit.mock.calls[0]?.[0].endDate).toEqual(
      new Date(2026, 9, 25, 17, 9),
    );
  });

  it("asks for the day the event ends next to the day it starts", () => {
    renderForm(vi.fn());

    expect(screen.getByRole("group", { name: "Fecha" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Hasta" })).toBeInTheDocument();
  });

  it("offers to repeat an event of one day but not one of several days", () => {
    const { unmount } = renderForm(vi.fn());
    expect(
      screen.getByRole("combobox", { name: "Se repite" }),
    ).toBeInTheDocument();
    unmount();

    renderForm(vi.fn(), false, {
      ...initialValues,
      endDate: new Date(2026, 9, 24, 17, 9),
    });

    expect(
      screen.queryByRole("combobox", { name: "Se repite" }),
    ).not.toBeInTheDocument();
  });

  it("does not save an event that ends before it starts", async () => {
    const user = userEvent.setup();
    const submit = vi.fn();
    renderForm(submit, false, {
      ...initialValues,
      name: "Congreso",
      // Same day, but the end time is earlier than the start time.
      endTime: new Date(2026, 9, 23, 16, 9),
    });

    await user.click(screen.getByRole("button", { name: "Guardar" }));

    expect(
      await screen.findByText("El evento debe terminar después de empezar"),
    ).toBeInTheDocument();
    expect(submit).not.toHaveBeenCalled();
  });

  it("cannot be typed into when it is not editable, and has no Guardar", () => {
    renderWith({ editable: false });

    expect(
      screen.getByPlaceholderText("Agregar título").matches(":disabled"),
    ).toBe(true);
    expect(screen.queryByRole("button", { name: "Guardar" })).toBeNull();
  });

  it("shows the kind as a value, not as buttons, when it is locked", () => {
    renderWith({
      initialValues: { ...initialValues, type: 1 },
      lockType: true,
    });

    expect(screen.getByText("Curso")).toBeTruthy();
    expect(screen.queryByRole("checkbox", { name: "Curso" })).toBeNull();
    expect(screen.queryByRole("checkbox", { name: "Evento" })).toBeNull();
  });

  it("says what is being created", async () => {
    const user = userEvent.setup();
    renderForm(vi.fn());

    expect(screen.getByText("Nuevo evento")).toBeInTheDocument();

    await user.click(screen.getByRole("checkbox", { name: "Curso" }));

    expect(screen.getByText("Nuevo curso")).toBeInTheDocument();
  });

  it("has the two kinds as a list of checkboxes, only one of them checked", async () => {
    const user = userEvent.setup();
    renderForm(vi.fn());

    const kinds = screen.getByRole("group", { name: "Tipo" });
    const event = within(kinds).getByRole("checkbox", { name: "Evento" });
    const course = within(kinds).getByRole("checkbox", { name: "Curso" });
    expect(event).toBeChecked();
    expect(course).not.toBeChecked();

    await user.click(course);

    expect(course).toBeChecked();
    expect(event).not.toBeChecked();
  });

  it("keeps the kind when the checked one is clicked again", async () => {
    const user = userEvent.setup();
    renderForm(vi.fn());

    await user.click(screen.getByRole("checkbox", { name: "Evento" }));

    expect(screen.getByRole("checkbox", { name: "Evento" })).toBeChecked();
  });

  it("groups the start and the end, each with its day and its hour", () => {
    renderForm(vi.fn());

    expect(screen.getByText("Empieza")).toBeInTheDocument();
    expect(screen.getByText("Termina")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Fecha" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Hasta" })).toBeInTheDocument();
    expect(
      screen.getByRole("group", { name: "Hora de inicio" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("group", { name: "Hora de fin" }),
    ).toBeInTheDocument();
  });

  it("offers the address of the sede and fills the place with it", async () => {
    api.address = "Av. Lima 123";
    const user = userEvent.setup();
    const submit = vi.fn();
    renderForm(submit, false, { ...initialValues, name: "Culto" });

    await user.click(
      screen.getByRole("button", {
        name: "Usar la dirección de la sede: Av. Lima 123",
      }),
    );

    expect(screen.getByLabelText("Lugar")).toHaveValue("Av. Lima 123");
    expect(
      screen.queryByRole("button", { name: /Usar la dirección de la sede/ }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(submit).toHaveBeenCalledOnce());
    expect(submit.mock.calls[0]?.[0].address).toBe("Av. Lima 123");
  });

  it("does not offer the address of the sede when there is none or it is read only", () => {
    renderForm(vi.fn());
    expect(
      screen.queryByRole("button", { name: /Usar la dirección de la sede/ }),
    ).not.toBeInTheDocument();
    cleanup();

    api.address = "Av. Lima 123";
    renderWith({ editable: false });
    expect(
      screen.queryByRole("button", { name: /Usar la dirección de la sede/ }),
    ).not.toBeInTheDocument();
  });

  it("shows each speaker as a chip with their initials", () => {
    renderForm(vi.fn(), false, {
      ...initialValues,
      speakers: [{ id: "p1", label: "María García" }],
    });

    expect(screen.getByLabelText("Ponentes")).toBeInTheDocument();
    const chip = screen.getByText("María García").closest(".MuiChip-root");
    expect(chip).toHaveTextContent("MG");
  });

  it("does not name a new event when the kind is locked", () => {
    renderWith({ lockType: true });

    expect(screen.queryByText("Nuevo evento")).not.toBeInTheDocument();
  });

  it("titles the sections of the form", () => {
    renderForm(vi.fn(), true);

    for (const name of ["Tipo", "Cuándo", "Dónde y quién", "Descripción"]) {
      expect(screen.getByText(name, { selector: "p" })).toBeInTheDocument();
    }
  });

  describe("as a sub-event", () => {
    const container = {
      title: "Congreso",
      start: new Date(2026, 9, 23, 0, 0),
      end: new Date(2026, 9, 25, 23, 0),
    };

    const renderSubEvent = (
      submit: (values: EventDetailFormData) => void = vi.fn(),
      values: Partial<EventDetailFormData> = {},
    ) =>
      renderWith({
        initialValues: {
          ...initialValues,
          name: "Taller",
          registrationMode: "INHERIT",
          ...values,
        },
        submit,
        showRegistration: true,
        container,
      });

    it("says which event it is part of and does not offer to repeat", () => {
      renderSubEvent();

      expect(screen.getByText("Parte de «Congreso»")).toBeInTheDocument();
      expect(
        screen.queryByRole("combobox", { name: "Se repite" }),
      ).not.toBeInTheDocument();
    });

    it.each(["Fecha", "Hasta"])(
      "does not let %s fall outside the days of its event",
      async (field) => {
        const user = userEvent.setup();
        renderSubEvent();

        await user.click(
          within(screen.getByRole("group", { name: field })).getByRole(
            "button",
          ),
        );
        const calendar = screen.getByRole("dialog");
        const day = (name: string) =>
          within(calendar).getByRole("gridcell", { name });

        expect(day("22")).toBeDisabled();
        expect(day("23")).toBeEnabled();
        expect(day("25")).toBeEnabled();
        expect(day("26")).toBeDisabled();
      },
    );

    it("offers to ask for a place in the event first only when it has its own sign-up", () => {
      const { unmount } = renderSubEvent();
      expect(
        screen.queryByLabelText(/Solo para quienes ya se inscribieron/),
      ).not.toBeInTheDocument();
      unmount();

      renderSubEvent(vi.fn(), { registrationMode: "OWN" });
      expect(
        screen.getByLabelText(
          "Solo para quienes ya se inscribieron a «Congreso»",
        ),
      ).toBeInTheDocument();
    });

    it("says it is entered with the sign-up of the event unless changed", () => {
      renderSubEvent();

      expect(screen.getByText(/la del evento/)).toBeInTheDocument();
      expect(screen.queryByLabelText(/Serie o curso/)).toBeNull();
    });

    it("asks how it is entered and saves the choice", async () => {
      const user = userEvent.setup();
      const submit = vi.fn();
      renderSubEvent(submit);
      expect(screen.getByText(/la del evento/)).toBeInTheDocument();

      await user.click(
        screen.getByRole("button", { name: "Cambiar la inscripción" }),
      );

      await user.click(screen.getByRole("combobox", { name: "Inscripción" }));
      await user.click(await screen.findByRole("option", { name: "Propia" }));
      await user.click(screen.getByRole("button", { name: "Guardar" }));

      await waitFor(() => expect(submit).toHaveBeenCalledOnce());
      expect(submit.mock.calls[0]?.[0].registrationMode).toBe("OWN");
    });

    it("saves the sign-up it sets up with just the seats", async () => {
      const user = userEvent.setup();
      const submit = vi.fn();
      renderSubEvent(submit, { registrationMode: "OWN" });

      await user.click(
        screen.getByRole("switch", { name: "Pedir inscripción" }),
      );
      await user.type(screen.getByLabelText("Cupos"), "25");
      await user.click(screen.getByRole("button", { name: "Guardar" }));

      await waitFor(() => expect(submit).toHaveBeenCalledOnce());
      expect(submit.mock.calls[0]?.[0]?.registration).toMatchObject({
        enabled: true,
        tickets: [{ name: "General", quantity: "25" }],
      });
    });

    it("does not save a ticket without a name and says why", async () => {
      const user = userEvent.setup();
      const submit = vi.fn();
      renderSubEvent(submit, { registrationMode: "OWN" });

      await user.click(
        screen.getByRole("switch", { name: "Pedir inscripción" }),
      );
      await user.click(
        screen.getByRole("button", { name: "Agregar otro tipo de ticket" }),
      );
      await user.clear(
        within(screen.getByRole("group", { name: "Ticket 2" })).getByLabelText(
          "Nombre",
        ),
      );
      await user.click(screen.getByRole("button", { name: "Guardar" }));

      expect(
        await screen.findByText("Ticket 2: ingrese el nombre"),
      ).toBeInTheDocument();
      expect(submit).not.toHaveBeenCalled();
    });

    it("sets up the sign-up only when it has its own", () => {
      const { unmount } = renderSubEvent();
      expect(
        screen.queryByRole("switch", { name: "Pedir inscripción" }),
      ).not.toBeInTheDocument();
      unmount();

      renderSubEvent(vi.fn(), { registrationMode: "OWN" });

      expect(
        screen.getByRole("switch", { name: "Pedir inscripción" }),
      ).toBeInTheDocument();
    });
  });
});

const NOTE = "Los campos con * son obligatorios.";

// A picker is a group of sections; the value it submits is in its own input.
const pickerInput = (name: string) =>
  screen.getByRole("group", { name }).parentElement?.querySelector("input");

describe("EventForm required fields", () => {
  it.each([
    ["a new event", true],
    ["the full form", false],
  ])("marks the title, days and hours of %s", (_name, basic) => {
    renderWith({
      basic,
      initialValues: { ...initialValues, endDate: new Date(2026, 9, 25) },
    });

    expect(screen.getByRole("textbox", { name: "Título" })).toBeRequired();
    for (const name of ["Fecha", "Hasta", "Hora de inicio", "Hora de fin"]) {
      expect(pickerInput(name)).toBeRequired();
      expect(
        screen.getByRole("group", { name }).parentElement,
      ).toHaveTextContent(`${name} *`);
    }
    expect(screen.getByText(NOTE)).toBeInTheDocument();
  });

  it("does not mark the place, the speakers or the description", () => {
    renderWith();

    for (const name of ["Lugar", "Ponentes", "Descripción"]) {
      expect(
        screen.getByRole(name === "Descripción" ? "textbox" : "combobox", {
          name,
        }),
      ).not.toBeRequired();
    }
  });

  it("has no note on a form that is only shown", () => {
    renderWith({ editable: false });

    expect(screen.queryByText(NOTE)).not.toBeInTheDocument();
  });
});
