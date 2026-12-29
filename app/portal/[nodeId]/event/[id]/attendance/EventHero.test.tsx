import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import { FormProvider, useForm } from "react-hook-form-mui";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EventHero } from "./EventHero";
import { eventFormValues } from "./eventFormValues";

vi.mock("@/app/(api)/generated", () => ({
  useGetEventsById: () => ({ data: undefined }),
  useGetOrganizationsById: () => ({ data: { address: "Av. Canadá 1290" } }),
}));

afterEach(cleanup);

const event: EventResponse = {
  id: "e1",
  title: "Congreso Avivamiento 2026",
  start: new Date(2026, 10, 13, 9, 0),
  end: new Date(2026, 10, 15, 20, 0),
  address: "Sede Central, Lima",
};

// The form of the edit mode, which the header reads when it is edited.
const WithForm = ({
  children,
  of,
}: Readonly<{ children: React.ReactNode; of: EventResponse }>) => {
  const form = useForm({ defaultValues: eventFormValues(of) });
  return <FormProvider {...form}>{children}</FormProvider>;
};

const setup = (props: Partial<React.ComponentProps<typeof EventHero>> = {}) => {
  const onEdit = vi.fn();
  const onDelete = vi.fn();
  const heroEvent = props.event ?? event;
  render(
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <WithForm of={heroEvent}>
        <EventHero
          nodeId="n1"
          event={event}
          generalAccess="ANYONE_WITH_LINK"
          canEdit
          canDelete
          editing={false}
          onEdit={onEdit}
          onDelete={onDelete}
          share={<button type="button">Compartir</button>}
          {...props}
        />
      </WithForm>
    </LocalizationProvider>,
  );
  return { onEdit, onDelete, user: userEvent.setup() };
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

  it("only shows the name, the day, the hours and the place until it is edited", () => {
    setup();

    expect(
      screen.queryByRole("button", { name: "Congreso Avivamiento 2026" }),
    ).toBeNull();
    for (const text of [
      "vie 13 nov a dom 15 nov",
      "09:00 a 20:00",
      "Sede Central, Lima",
    ]) {
      expect(screen.queryByRole("button", { name: text })).toBeNull();
    }
    expect(screen.queryByTestId("EditOutlinedIcon")).toBeNull();
  });

  it("starts editing from the button", async () => {
    const { onEdit, user } = setup();

    await user.click(screen.getByRole("button", { name: "Editar" }));

    expect(onEdit).toHaveBeenCalledOnce();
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

describe("EventHero while it is edited", () => {
  const edited = (
    props: Partial<React.ComponentProps<typeof EventHero>> = {},
  ) =>
    setup({
      editing: true,
      editActions: <button type="button">Guardar</button>,
      ...props,
    });

  it("turns the name into a field, and the place too", () => {
    edited();

    expect(screen.getByRole("textbox", { name: "Nombre" })).toHaveValue(
      "Congreso Avivamiento 2026",
    );
    expect(screen.getByRole("combobox", { name: "Lugar" })).toHaveValue(
      "Sede Central, Lima",
    );
    expect(screen.queryByRole("heading")).toBeNull();
  });

  it("shows the day and the hours of the form as chips that open their card", async () => {
    const { user } = edited();

    expect(
      screen.getByRole("button", { name: "vie 13 nov a dom 15 nov" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "09:00 a 20:00" }));
    const card = screen.getByRole("dialog", { name: "Cambiar la hora" });
    await user.click(within(card).getByRole("button", { name: "Aceptar" }));

    expect(
      screen.getByRole("button", { name: "09:00 a 20:00" }),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "vie 13 nov a dom 15 nov" }),
    );
    expect(
      screen.getByRole("dialog", { name: "Cambiar la fecha" }),
    ).toBeInTheDocument();
  });

  it("does not break while the form holds a date or a time it could not read", () => {
    edited({ event: { ...event, start: new Date(Number.NaN) } });

    expect(screen.getByRole("button", { name: "Sin fecha" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Sin hora" })).toBeVisible();
  });

  it("gives the header to the buttons it is given, in place of share, edit and delete", () => {
    edited();

    expect(screen.getByRole("button", { name: "Guardar" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Compartir" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Editar" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Más acciones" })).toBeNull();
  });
});
