import { test, expect } from "./fixtures";
import { firstCalendarSlot } from "./calendar";

const story = {
  tag: "@story",
  annotation: { type: "issue", description: "#182" },
};

test.describe("Eventos › Creación", story, () => {
  const nodeId = "11111111-1111-1111-1111-111111111111";
  const eventId = "33333333-3333-3333-3333-333333333333";

  const casos = [
    { nombre: "Evento", tipo: "evento", boton: "Evento", esCurso: false },
    { nombre: "Curso", tipo: "curso", boton: "Curso", esCurso: true },
  ];

  for (const caso of casos) {
    test(`crea un ${caso.tipo} desde el calendario con solo lo básico y avisa que se guardó`, async ({
      page,
    }) => {
      const { faker } = await import("@faker-js/faker");

      //Mock de post
      let enviado: { isACourse?: boolean; speakerIds?: string[] } = {};
      await page.route("**/events", async (route) => {
        if (route.request().method() === "POST") {
          enviado = route.request().postDataJSON();
          await route.fulfill({
            status: 201,
            contentType: "application/json",
            body: JSON.stringify(eventId),
          });
        }
      });

      //Al guardar se abre la pantalla del evento. Si no cargara, su aviso de
      //error taparía el de «Guardado exitosamente» casi al instante.
      await page.route(`**/events/${eventId}**`, async (route) => {
        if (route.request().url().endsWith("/attendance")) {
          await route.fulfill({ status: 204 });
          return;
        }
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            id: eventId,
            title: "Evento nuevo",
            start: "2030-01-05T15:00:00Z",
            end: "2030-01-05T17:00:00Z",
            isACourse: caso.esCurso,
            speakers: [],
          }),
        });
      });

      //2 Navegación
      await page.goto(`/portal/${nodeId}/event`);

      //Esperamos que cargue un elemento
      await expect(
        page.getByRole("heading", { name: /eventos y cursos/i }),
      ).toBeVisible();

      //3 Abrir el formulario
      await firstCalendarSlot(page).click({ force: true });

      //4 Llenar el eventForm
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();

      //Seleccionar el tipo
      await dialog
        .getByRole("checkbox", { name: caso.boton, exact: true })
        .check();

      //Título dinámico
      await dialog
        .getByPlaceholder(/Agregar título/i)
        .fill(`${caso.nombre} ${faker.company.name()}`);

      //El lugar, los ponentes y la inscripción se agregan después, en la
      //pantalla del evento
      await expect(dialog.getByPlaceholder(/Agregar lugar/i)).toHaveCount(0);
      await expect(dialog.getByPlaceholder(/Agregar ponente/i)).toHaveCount(0);

      //Descripción
      await dialog
        .getByPlaceholder(/Agregar descripción/i)
        .fill(faker.lorem.paragraph());

      //5 Guardar
      const btnGuardar = dialog.getByRole("button", { name: /Guardar/i });
      await btnGuardar.click();

      //6 Verificación
      await expect(
        page.getByRole("alert").filter({ hasText: /Guardado exitosamente/i }),
      ).toBeVisible();
      expect(enviado.isACourse).toBe(caso.esCurso);
      expect(enviado.speakerIds).toEqual([]);
      await expect(page).toHaveURL(
        new RegExp(`/portal/${nodeId}/event/${eventId}/attendance$`),
      );
    });
  }

  test("el evento recién creado ofrece lo que le falta y deja agregar el lugar editando", async ({
    page,
  }) => {
    let evento: Record<string, unknown> = {
      id: eventId,
      title: "Culto dominical",
      start: "2030-01-05T15:00:00Z",
      end: "2030-01-05T17:00:00Z",
      isACourse: false,
      speakers: [],
    };
    let enviado: { address?: string; name?: string } = {};
    await page.route(`**/organizations/${nodeId}`, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ id: nodeId, address: "Calle Principal 123" }),
      }),
    );
    await page.route("**/people*", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ content: [] }),
      }),
    );
    await page.route(`**/v1/events/${eventId}/registration`, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ enabled: false, tickets: [] }),
      }),
    );
    await page.route(`**/v1/events/${eventId}`, async (route) => {
      if (route.request().method() === "PUT") {
        enviado = route.request().postDataJSON();
        evento = { ...evento, address: enviado.address };
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ id: eventId }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(evento),
      });
    });

    await page.goto(`/portal/${nodeId}/event/${eventId}/attendance`);

    const lista = page.getByRole("region", { name: "Completa tu evento" });
    await expect(lista).toContainText("0 de 2");
    // Agregar el lugar entra al modo edición con el foco en ese campo.
    await lista.getByRole("button", { name: "Agregar lugar" }).click();
    const lugar = page.getByRole("combobox", { name: "Lugar" });
    await expect(lugar).toBeFocused();
    await lugar.fill("Sede central");
    await page.getByRole("button", { name: "Guardar", exact: true }).click();

    await expect(lista).toContainText("1 de 2");
    await expect(lista).toContainText("Lugar · Sede central");
    expect(enviado).toMatchObject({
      name: "Culto dominical",
      address: "Sede central",
    });
  });
});
