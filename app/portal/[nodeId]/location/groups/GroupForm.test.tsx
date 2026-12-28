import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defaultVisibility } from "@/app/(components)/visibility";
import { emptySocialLinks } from "@/app/(components)/SocialLinks";
import { GroupForm, type GroupInitialValues } from "./GroupForm";

vi.mock("@/app/(api)/generated", () => ({}));

afterEach(cleanup);

const initialValues: GroupInitialValues = {
  name: "Jóvenes",
  description: "",
  type: "GROUP",
  socialLinks: emptySocialLinks,
  ...defaultVisibility,
};

const setup = (canSave = true, values = initialValues) => {
  const submit = vi.fn().mockResolvedValue(undefined);
  render(
    <GroupForm
      initialValues={values}
      submit={submit}
      canSave={canSave}
      slug="jovenes-x7k2"
    />,
  );
  return { submit, user: userEvent.setup() };
};

const submittedValues = (submit: ReturnType<typeof vi.fn>) =>
  submit.mock.calls[0]![0] as GroupInitialValues;

describe("GroupForm", () => {
  it("does not manage people: they live in Personas", () => {
    setup();

    expect(screen.queryByText("Miembros")).toBeNull();
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.queryByRole("checkbox", { name: /invitar/i })).toBeNull();
  });

  it("saves only the group data", async () => {
    const { submit, user } = setup();

    await user.type(screen.getByLabelText("Descripción"), "Sábados");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(submit).toHaveBeenCalledOnce();
    const values = submittedValues(submit);
    expect(values).toMatchObject({ name: "Jóvenes", description: "Sábados" });
    expect(values).not.toHaveProperty("members");
    expect(values).not.toHaveProperty("leaders");
  });

  it("is split in sections with a title each", () => {
    setup();

    for (const name of [
      "Identidad",
      "Reunión",
      "Visibilidad",
      "Redes sociales y sitio web",
    ]) {
      expect(screen.getByRole("heading", { name })).toBeTruthy();
    }
  });

  it("follows the name as it is typed in the header", async () => {
    const { user } = setup();

    await user.clear(screen.getByLabelText(/Nombre/));
    await user.type(screen.getByLabelText(/Nombre/), "Alabanza");

    expect(
      screen.getByRole("heading", { level: 1, name: "Alabanza" }),
    ).toBeTruthy();
  });

  it("saves the type chosen with the checkboxes", async () => {
    const { submit, user } = setup();

    expect(screen.getByRole("checkbox", { name: "Grupo" })).toBeChecked();
    await user.click(screen.getByRole("checkbox", { name: "Ministerio" }));
    expect(screen.getByRole("checkbox", { name: "Grupo" })).not.toBeChecked();
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(submittedValues(submit).type).toBe("MINISTRY");
  });

  it("keeps the type when the chosen button is pressed again", async () => {
    const { submit, user } = setup();

    await user.click(screen.getByRole("checkbox", { name: "Grupo" }));
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(submittedValues(submit).type).toBe("GROUP");
  });

  it("saves the schedule typed in Reunión", async () => {
    const { submit, user } = setup();

    await user.type(screen.getByLabelText("Horario"), "Sábados 5 pm");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(submittedValues(submit).schedule).toBe("Sábados 5 pm");
  });

  it("saves who sees the people", async () => {
    const { submit, user } = setup();

    await user.click(screen.getByRole("radio", { name: "Solo líderes" }));
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(submittedValues(submit).memberVisibility).toBe("LEADERS");
  });

  it("saves the links typed", async () => {
    const { submit, user } = setup();

    await user.type(
      screen.getByLabelText("Instagram"),
      "https://instagram.com/jovenes",
    );
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(submittedValues(submit).socialLinks.instagramUrl).toBe(
      "https://instagram.com/jovenes",
    );
  });

  it("asks for a name before saving", async () => {
    const { submit, user } = setup(true, { ...initialValues, name: "" });

    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(
      await screen.findByText(
        "Por favor ingrese el nombre del Grupo o ministerio",
      ),
    ).toBeTruthy();
    expect(submit).not.toHaveBeenCalled();
  });

  it("says why a wrong link is not saved", async () => {
    const { submit, user } = setup();

    await user.type(screen.getByLabelText("Sitio web"), "mi sitio");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(
      await screen.findByText(
        "Debe ser un enlace que empiece con http:// o https://",
      ),
    ).toBeTruthy();
    expect(submit).not.toHaveBeenCalled();
  });

  it("marks only the name as required, and says what the mark means", () => {
    setup();

    expect(screen.getByRole("textbox", { name: "Nombre" })).toBeRequired();
    for (const name of ["Descripción", "Horario", "Sitio web"]) {
      expect(screen.getByRole("textbox", { name })).not.toBeRequired();
    }
    expect(screen.getByText("Los campos con * son obligatorios.")).toBeTruthy();
  });

  it("has the image upload off and says why when the user gets close", async () => {
    const { user } = setup();

    const upload = screen.getByRole("button", {
      name: "Subir imagen (próximamente)",
    });
    expect(upload.getAttribute("aria-disabled")).toBe("true");

    await user.hover(upload);
    expect(await screen.findByText("Estamos trabajando en ello")).toBeTruthy();
  });

  it("hides the save button without permission", () => {
    setup(false);

    expect(
      screen.queryByRole("button", { name: "Guardar cambios" }),
    ).toBeNull();
  });

  it("shows the data but does not let change it without permission", () => {
    setup(false);

    expect(screen.getByText(/no cambiarlos/)).toBeTruthy();
    expect(screen.getByLabelText(/Nombre/).hasAttribute("disabled")).toBe(true);
    expect(screen.getByLabelText("Descripción").hasAttribute("disabled")).toBe(
      true,
    );
    expect(screen.getByLabelText("Horario").hasAttribute("disabled")).toBe(
      true,
    );
    expect(
      screen
        .getByRole("radio", { name: "Solo líderes" })
        .hasAttribute("disabled"),
    ).toBe(true);
  });

  it("does not show the read-only notice to who can save", () => {
    setup();

    expect(screen.queryByText(/no cambiarlos/)).toBeNull();
  });
});
