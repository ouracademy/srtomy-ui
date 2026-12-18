import { test, expect } from "./fixtures";

test.describe(
  "Iglesia › Planes en la landing",
  { tag: "@story", annotation: { type: "issue", description: "#278" } },
  () => {
    test("muestra Gratis, Básico y Completo con sus precios y lo que incluyen @captura", async ({
      page,
    }) => {
      await page.goto("/");
      await page.getByRole("link", { name: "Ver precios" }).first().click();

      const plans = page.locator("#precios").getByRole("article");
      await expect(plans).toHaveCount(3);
      await expect(plans.nth(0)).toContainText("Gratis");
      await expect(plans.nth(1)).toContainText("S/ 45");
      await expect(plans.nth(1)).toContainText("S/ 450 al año");
      await expect(plans.nth(2)).toContainText("S/ 99");
      await expect(plans.nth(2)).toContainText("S/ 990 al año");
      await expect(plans.nth(2)).toContainText("Personas sin límite");
      await expect(page.getByText("Semilla")).toHaveCount(0);

      await plans.first().scrollIntoViewIfNeeded();
      await test
        .info()
        .attach("captura: los tres planes de la landing con sus precios", {
          body: await page.screenshot(),
          contentType: "image/png",
        });
    });
  },
);
