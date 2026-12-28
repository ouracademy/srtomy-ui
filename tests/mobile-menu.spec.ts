import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "./fixtures";

const story = {
  tag: "@story",
  annotation: { type: "issue", description: "#185" },
};

const nodeId = "11111111-1111-1111-1111-111111111111";

const json = (body: unknown) => ({
  status: 200,
  contentType: "application/json",
  body: JSON.stringify(body),
});

test.describe("Portal › Menú en móvil", story, () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test.beforeEach(async ({ page }) => {
    await page.route(`**/organizations/${nodeId}`, (route) =>
      route.fulfill(
        json({ id: nodeId, name: "Sede Central", type: "LOCATION" }),
      ),
    );
    await page.route("**/organizations/*/positions**", (route) =>
      route.fulfill(json([])),
    );
    await page.route("**/organizations/*/childs**", (route) =>
      route.fulfill(json([])),
    );
    await page.route("**/people**", (route) =>
      route.fulfill(json({ content: [] })),
    );
  });

  test("las opciones del menú se ven al abrirlo", async ({ page }) => {
    await page.goto(`/portal/${nodeId}/location`);

    const bar = page.getByRole("navigation", { name: "Menú del celular" });
    for (const label of ["Inicio", "Personas", "Eventos", "Grupos"]) {
      await expect(bar.getByText(label, { exact: true })).toBeVisible();
    }
    await bar.getByRole("button", { name: "Más" }).click();

    const sheet = page.getByRole("dialog", { name: "Más opciones" });
    for (const label of [
      "Directorio",
      "Datos de la sede",
      "Cargos y accesos",
      "WhatsApp",
      "Mi espacio",
    ]) {
      await expect(sheet.getByText(label, { exact: true })).toBeVisible();
    }
  });

  test("el texto del menú tiene contraste suficiente", async ({ page }) => {
    await page.goto(`/portal/${nodeId}/location`);
    const bar = page.getByRole("navigation", { name: "Menú del celular" });
    await expect(bar).toBeVisible();
    const inBar = await new AxeBuilder({ page })
      .include('nav[aria-label="Menú del celular"]')
      .withRules(["color-contrast"])
      .analyze();

    await bar.getByRole("button", { name: "Más" }).click();
    await expect(
      page.getByRole("dialog", { name: "Más opciones" }),
    ).toBeVisible();
    const inSheet = await new AxeBuilder({ page })
      .include(".MuiDrawer-paper")
      .withRules(["color-contrast"])
      .analyze();

    expect(
      [...inBar.violations, ...inSheet.violations].flatMap((v) =>
        v.nodes.map((n) => n.target.join(" ")),
      ),
    ).toEqual([]);
  });
});
