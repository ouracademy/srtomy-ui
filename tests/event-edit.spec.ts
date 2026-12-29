import { test, expect } from "./fixtures";

/** Level of the test pyramid and the issue it checks (the `testing` skill). */
const story = {
  tag: "@story",
  annotation: { type: "issue", description: "#167" },
};

test.describe("Eventos › Edición", story, () => {
  const nodeId = "11111111-1111-1111-1111-111111111111";
  const eventId = "33333333-3333-3333-3333-333333333333";
  let repeats = false;
  let putBody: Record<string, unknown> | undefined;
  let putStatus = 200;

  test.beforeEach(async ({ page }) => {
    repeats = false;
    putBody = undefined;
    putStatus = 200;
    await page.route(`**/events/${eventId}**`, async (route) => {
      const request = route.request();
      if (request.url().endsWith("/attendance")) {
        await route.fulfill({ status: 204 });
        return;
      }
      if (request.method() === "PUT") {
        putBody = request.postDataJSON();
        await route.fulfill(
          putStatus === 200
            ? {
                status: 200,
                contentType: "application/json",
                body: JSON.stringify({
                  id: eventId,
                  keptEvents: 1,
                  notifiedPeople: 2,
                }),
              }
            : {
                status: 400,
                contentType: "application/problem+json",
                body: JSON.stringify({
                  detail: "La hora de fin no puede ser anterior a la de inicio",
                }),
              },
        );
        return;
      }
      if (request.method() === "GET") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            id: eventId,
            title: "Servicio Dominical",
            start: "2026-11-01T15:00:00Z",
            end: "2026-11-01T17:00:00Z",
            isACourse: false,
            speakers: [],
            recurrence: repeats
              ? {
                  frequency: "WEEKLY",
                  interval: 1,
                  daysOfWeek: [0],
                  endType: "NEVER",
                  timeZone: "America/Lima",
                }
              : undefined,
          }),
        });
      }
    });
    await page.route("**/people*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ content: [] }),
      });
    });
  });

  test("edita un evento suelto y lo guarda con el botón Guardar @captura", async ({
    page,
  }) => {
    await page.goto(`/portal/${nodeId}/event/${eventId}/attendance`);
    await expect(
      page.getByRole("heading", { name: "Servicio Dominical" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Editar", exact: true }).click();
    await page
      .getByRole("textbox", { name: "Nombre" })
      .fill("Culto de oración");
    await page.getByRole("button", { name: "Guardar", exact: true }).click();

    await expect(
      page.getByRole("alert").filter({ hasText: /Evento actualizado/ }),
    ).toBeVisible();
    expect(putBody).toMatchObject({
      name: "Culto de oración",
      organizationId: nodeId,
      isACourse: false,
      option: "THIS_EVENT",
    });
    expect(putBody?.recurrence).toBeUndefined();
    await expect(page.getByRole("note")).toBeHidden();
    await expect(
      page.getByRole("heading", { name: "Servicio Dominical" }),
    ).toBeVisible();
  });

  test("guarda todo lo que se cambió en una sola petición", async ({
    page,
  }) => {
    await page.route(`**/organizations/${nodeId}`, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ id: nodeId }),
      }),
    );
    await page.goto(`/portal/${nodeId}/event/${eventId}/attendance`);
    await page.getByRole("button", { name: "Editar", exact: true }).click();
    await page
      .getByRole("textbox", { name: "Nombre" })
      .fill("Culto de oración");
    await page.getByRole("combobox", { name: "Lugar" }).fill("Sede central");
    await page.getByRole("textbox", { name: "Descripción" }).fill("Para todos");
    await page.getByRole("button", { name: "Guardar", exact: true }).click();

    await expect(
      page.getByRole("alert").filter({ hasText: /Evento actualizado/ }),
    ).toBeVisible();
    expect(putBody).toMatchObject({
      name: "Culto de oración",
      address: "Sede central",
      description: "Para todos",
    });
  });

  test("en una serie pregunta a qué eventos aplicar el cambio", async ({
    page,
  }) => {
    repeats = true;
    await page.goto(`/portal/${nodeId}/event/${eventId}/attendance`);
    await page.getByRole("button", { name: "Editar", exact: true }).click();
    await page.getByRole("textbox", { name: "Nombre" }).fill("Servicio");
    await page.getByRole("button", { name: "Guardar", exact: true }).click();

    const dialog = page.getByRole("dialog", {
      name: "Editar el evento recurrente",
    });
    await dialog.getByLabel("Todos los eventos").check();
    await dialog.getByRole("button", { name: "Guardar cambios" }).click();

    await expect(
      page.getByRole("alert").filter({
        hasText:
          "Se avisó por correo a 2 personas. 1 evento con inscritos, asistencia o ya pasados no cambiaron.",
      }),
    ).toBeVisible();
    expect(putBody).toMatchObject({ name: "Servicio", option: "ALL_EVENTS" });
    expect(putBody?.recurrence).toBeUndefined();
  });

  test("muestra la explicación de la API si no se pudo guardar", async ({
    page,
  }) => {
    putStatus = 400;
    await page.goto(`/portal/${nodeId}/event/${eventId}/attendance`);
    await page.getByRole("button", { name: "Editar", exact: true }).click();
    await page.getByRole("textbox", { name: "Nombre" }).fill("Otro nombre");
    await page.getByRole("button", { name: "Guardar", exact: true }).click();

    await expect(
      page.getByText("La hora de fin no puede ser anterior a la de inicio"),
    ).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Nombre" })).toBeEnabled();
  });

  test("el aviso de los correos solo se ve mientras se edita", async ({
    page,
  }) => {
    await page.goto(`/portal/${nodeId}/event/${eventId}/attendance`);
    await expect(page.getByRole("note")).toBeHidden();

    await page.getByRole("button", { name: "Editar", exact: true }).click();

    await expect(page.getByRole("note")).toContainText(/recibirán un correo/);
  });

  test("Cancelar pregunta antes de descartar los cambios", async ({ page }) => {
    await page.goto(`/portal/${nodeId}/event/${eventId}/attendance`);
    await page.getByRole("button", { name: "Editar", exact: true }).click();
    await page.getByRole("textbox", { name: "Nombre" }).fill("Descartado");
    await page.getByRole("button", { name: "Cancelar" }).click();

    await page
      .getByRole("dialog", { name: "¿Descartar los cambios?" })
      .getByRole("button", { name: "Descartar" })
      .click();

    await expect(
      page.getByRole("heading", { name: "Servicio Dominical" }),
    ).toBeVisible();
    await expect(page.getByRole("note")).toBeHidden();
    expect(putBody).toBeUndefined();
  });
});
