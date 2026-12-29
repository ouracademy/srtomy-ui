import { CHURCH_ID, NODE_ID } from "./e2e-env";
import { test, expect } from "./fixtures";
import type { Page } from "@playwright/test";

// The dialog of a limit of the plan from anywhere in the portal
// (ouracademy/srtomy-ui#334). The flag release_plans_and_payments is on in the
// e2e server (playwright.config.ts).
const json = (body: unknown, status = 200) => ({
  status,
  contentType: "application/json",
  body: JSON.stringify(body),
});

const paymentRequired = (detail: string, code: string) =>
  json({ status: 402, title: "Payment Required", detail, code }, 402);

const freeChurch = {
  churchId: CHURCH_ID,
  plan: "FREE",
  status: "FREE",
  people: 50,
  locations: 1,
  maxPeople: 50,
  maxLocations: 1,
  currency: "PEN",
  plans: [
    { plan: "FREE", name: "Gratis", maxPeople: 50, maxLocations: 1 },
    {
      plan: "BASIC",
      name: "Básico",
      maxPeople: 150,
      maxLocations: 1,
      monthlyPrice: 45,
      yearlyPrice: 450,
    },
    { plan: "COMPLETE", name: "Completo", monthlyPrice: 99, yearlyPrice: 990 },
  ],
};

const limitDialog = async (page: Page, what: string) => {
  const dialog = page.getByRole("dialog", {
    name: "Llegaste al tope de tu plan",
  });
  await expect(dialog).toContainText(what);
  // Wait for the fade-in so the picture shows it whole.
  await expect(dialog.locator("xpath=..")).toHaveCSS("opacity", "1");
  return dialog;
};

const capture = async (page: Page, what: string) =>
  test.info().attach(`captura: ${what}`, {
    body: await page.screenshot(),
    contentType: "image/png",
  });

test.describe(
  "Iglesia › Plan y pagos",
  { tag: "@story", annotation: { type: "issue", description: "#334" } },
  () => {
    test.beforeEach(async ({ page }) => {
      await page.route(`**/v1/organizations/${NODE_ID}`, (route) =>
        route.fulfill(
          json({ id: NODE_ID, name: "Sede Central", type: "LOCATION" }),
        ),
      );
      await page.route(`**/v1/organizations/${CHURCH_ID}`, (route) =>
        route.fulfill(
          json({ id: CHURCH_ID, name: "Iglesia E2E", type: "CHURCH" }),
        ),
      );
      await page.route(`**/v1/organizations/${CHURCH_ID}/billing`, (route) =>
        route.fulfill(json(freeChurch)),
      );
      await page.route("**/v1/me/permissions**", (route) =>
        route.fulfill(
          json(["org.read", "members.read", "members.write", "billing.manage"]),
        ),
      );
    });

    test("al registrar una segunda sede solo sale el diálogo del tope @captura", async ({
      page,
    }) => {
      await page.route("**/v1/organizations/locations", (route) =>
        route.fulfill(
          paymentRequired(
            "El plan Gratis incluye una sede.",
            "limit.locations",
          ),
        ),
      );
      await page.goto(`/portal/${CHURCH_ID}/location/new`);
      await page.getByRole("textbox", { name: /^Nombre/ }).fill("Sede Norte");
      await page.getByRole("button", { name: "Guardar" }).click();

      await limitDialog(page, "Plan Completo");
      // No toast of the screen on top of the dialog.
      await expect(page.getByRole("alert")).toHaveText([]);
      await capture(page, "el tope de sedes, sin otro aviso");
    });

    test("desde una sede «Ver planes» lleva al plan de la iglesia @captura", async ({
      page,
    }) => {
      await page.route("**/v1/people/matches**", (route) =>
        route.fulfill(json([])),
      );
      await page.route("**/v1/people", (route) =>
        route.fulfill(
          paymentRequired(
            "El plan Gratis incluye hasta 50 personas.",
            "limit.people",
          ),
        ),
      );
      await page.goto(`/portal/${NODE_ID}/person/create`);
      await page.getByRole("textbox", { name: /^Nombre/ }).fill("Rosa");
      await page.getByRole("textbox", { name: /Apellido/ }).fill("Quispe");
      await page.getByRole("button", { name: "Guardar" }).click();

      const dialog = await limitDialog(page, "Plan Básico");
      await capture(page, "el diálogo abierto desde una sede");

      await dialog.getByRole("link", { name: "Ver planes" }).click();
      await expect(page).toHaveURL(`/portal/${CHURCH_ID}/billing`);
      await expect(page.getByLabel("Tu plan actual")).toContainText("Gratis");
      await expect(
        page.getByText("No se pudo cargar la información"),
      ).toHaveCount(0);
    });
  },
);
