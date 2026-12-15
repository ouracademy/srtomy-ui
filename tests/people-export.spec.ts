import { readFileSync } from "node:fs";
import { test, expect } from "./fixtures";
import { NODE_ID } from "./e2e-env";

const json = (body: unknown) => ({
  status: 200,
  contentType: "application/json",
  body: JSON.stringify(body),
});

test.describe(
  "Personas › Exportar a Excel",
  { tag: "@story", annotation: { type: "issue", description: "#244" } },
  () => {
    test("descarga las personas de la lista con el nombre de la sede y la fecha @captura", async ({
      page,
    }) => {
      await page.route(`**/v1/organizations/${NODE_ID}`, (route) =>
        route.fulfill(
          json({ id: NODE_ID, name: "Sede Central", type: "LOCATION" }),
        ),
      );
      await page.route("**/v1/people?*", (route) =>
        route.fulfill(
          json({
            content: [
              { id: "p1", fullName: "Ana Díaz", memberState: "MEMBER" },
              { id: "p2", fullName: "Beto Ruiz", memberState: "VISITOR" },
            ],
            totalElements: 2,
            totalPages: 1,
          }),
        ),
      );

      await page.goto(`/portal/${NODE_ID}/person`);
      await expect(page.getByText("Beto Ruiz")).toBeVisible();
      const button = page.getByRole("button", { name: "Exportar a Excel" });
      // Steps of the flow for the PR's captures (scripts/evidence.mts).
      await test
        .info()
        .attach("captura: el ícono de descarga en la pantalla de personas", {
          body: await page.screenshot(),
          contentType: "image/png",
        });
      // The icon says what it does in its tooltip.
      await button.hover();
      await expect(page.getByRole("tooltip")).toHaveText("Exportar a Excel");
      // Fully faded in, so the capture shows it.
      await expect(page.locator(".MuiTooltip-tooltip")).toHaveCSS(
        "opacity",
        "1",
      );
      await test
        .info()
        .attach("captura: el tooltip al pasar el mouse, antes de descargar", {
          body: await page.screenshot(),
          contentType: "image/png",
        });

      const downloading = page.waitForEvent("download");
      await button.click();
      const download = await downloading;

      expect(download.suggestedFilename()).toMatch(
        /^personas-sede-central-\d{4}-\d{2}-\d{2}\.xlsx$/,
      );
      // A real .xlsx is a zip file: it starts with "PK".
      const file = readFileSync(await download.path());
      expect(file.subarray(0, 2).toString()).toBe("PK");
      // Ready for another download once this one ends (the final capture):
      // while busy MUI fades the icon to transparent, so wait for its color
      // (primary) to return.
      await expect(button).toBeEnabled();
      await expect(button).toHaveCSS("color", "rgb(25, 118, 210)");
    });
  },
);
