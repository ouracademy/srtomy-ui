import { expect, test } from "./fixtures";

const story = {
  tag: "@story",
  annotation: { type: "issue", description: "#180" },
};

test.describe("Iglesia › Grupos y ministerios", story, () => {
  const nodeId = "11111111-1111-1111-1111-111111111111";
  const groupId = "33333333-3333-3333-3333-333333333333";

  test.beforeEach(async ({ page }) => {
    //1.
    await page.route(`**/organizations/${groupId}`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: groupId,
          name: "Grupo de Jóvenes",
          description: "Reunión de los sábados",
          type: "GROUP",
          parentId: nodeId,
        }),
      });
    });
    await page.route(`**/organizations/${groupId}/childs**`, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: "[]",
      }),
    );
    //2b. Mock del guardado (PUT)
    await page.route(
      `**/organizations/locations/childs/${groupId}`,
      async (route) => {
        if (route.request().method() !== "PUT") return route.fallback();
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ id: groupId, name: "Grupo de Jóvenes" }),
        });
      },
    );
  });

  test("abre un grupo con sus datos, lo edita y guarda lo cambiado", async ({
    page,
  }) => {
    // A group is a node of its own: its page edits it and lists its subgroups.
    await page.goto(`/portal/${groupId}/location`);

    //A. Verificar que los datos se cargaron correctamente
    const nameInput = page.getByRole("textbox", { name: /nombre/i });
    await expect(nameInput).toHaveValue("Grupo de Jóvenes");

    const description = page.getByRole("textbox", { name: /descripción/i });
    await expect(description).toHaveValue("Reunión de los sábados");

    //B. Editar el nombre (la gente se gestiona desde Personas)
    await nameInput.fill("Grupo de Jóvenes - Editado");

    //C. Guardar y verificar lo que se envía a la API
    const saved = page.waitForRequest(
      (request) =>
        request.method() === "PUT" &&
        request.url().endsWith(`/organizations/locations/childs/${groupId}`),
    );
    await page.getByRole("button", { name: /Guardar/i }).click();

    expect((await saved).postDataJSON()).toEqual({
      name: "Grupo de Jóvenes - Editado",
      description: "Reunión de los sábados",
      type: "GROUP",
      socialLinks: {},
      schedule: "",
      memberVisibility: "PUBLIC",
      showOrgChart: true,
    });
    await expect(page.getByText("Guardado exitosamente")).toBeVisible();
  });
});
