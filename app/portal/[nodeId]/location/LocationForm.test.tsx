import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defaultVisibility } from "@/app/(components)/visibility";
import { emptySocialLinks } from "@/app/(components)/SocialLinks";
import { LocationForm } from "./LocationForm";
import type { OrganizationDetailForm } from "./LocationSchema";

vi.mock("@/app/(api)/generated", () => ({}));

afterEach(cleanup);

const initialValues: OrganizationDetailForm = {
  name: "Sede Norte",
  address: "Av. Siempre Viva 123",
  phoneNumber: "",
  socialLinks: emptySocialLinks,
  ...defaultVisibility,
};

const setup = () => {
  const submit = vi.fn().mockResolvedValue(undefined);
  render(
    <LocationForm
      title="Datos de la sede"
      initialValues={initialValues}
      submit={submit}
    />,
  );
  return { submit, user: userEvent.setup() };
};

describe("LocationForm", () => {
  it("saves a link typed for a network", async () => {
    const { submit, user } = setup();

    await user.type(
      screen.getByRole("textbox", { name: "Facebook" }),
      "https://facebook.com/sedenorte",
    );
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(submit).toHaveBeenCalledOnce();
    expect(submit.mock.calls[0]![0]).toMatchObject({
      name: "Sede Norte",
      socialLinks: { facebookUrl: "https://facebook.com/sedenorte" },
    });
  });

  it("says why a wrong link is not saved", async () => {
    const { submit, user } = setup();

    await user.type(
      screen.getByRole("textbox", { name: "Sitio web" }),
      "sitio",
    );
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(
      await screen.findByText(
        "Debe ser un enlace que empiece con http:// o https://",
      ),
    ).toBeTruthy();
    expect(submit).not.toHaveBeenCalled();
  });

  it("is split in sections with a title each", () => {
    setup();

    for (const name of [
      "Identidad",
      "Redes sociales y sitio web",
      "Horario",
      "Visibilidad",
    ]) {
      expect(screen.getByRole("heading", { name })).toBeTruthy();
    }
  });

  it("marks only the name as required, and says what the mark means", () => {
    setup();

    expect(screen.getByRole("textbox", { name: "Nombre" })).toBeRequired();
    for (const name of ["Dirección", "Horario de reunión", "Sitio web"]) {
      expect(screen.getByRole("textbox", { name })).not.toBeRequired();
    }
    expect(screen.getByText("Los campos con * son obligatorios.")).toBeTruthy();
  });

  it("asks for a name before saving", async () => {
    const { submit, user } = setup();

    await user.clear(screen.getByRole("textbox", { name: "Nombre" }));
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(await screen.findByText("Por favor ingrese el nombre")).toBeTruthy();
    expect(submit).not.toHaveBeenCalled();
  });

  it("hides the save button without permission", () => {
    render(
      <LocationForm
        title="Datos de la sede"
        initialValues={initialValues}
        submit={vi.fn()}
        canSave={false}
      />,
    );

    expect(
      screen.queryByRole("button", { name: "Guardar cambios" }),
    ).toBeNull();
  });
});
