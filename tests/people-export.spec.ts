import { test, expect } from "./fixtures";
import { NODE_ID } from "./e2e-env";
import { exportToExcel, json } from "./excel-export";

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
      await exportToExcel(
        page,
        button,
        /^personas-sede-central-\d{4}-\d{2}-\d{2}\.xlsx$/,
        async (name) => {
          await test.info().attach(name, {
            body: await page.screenshot(),
            contentType: "image/png",
          });
        },
      );
    });
  },
);
