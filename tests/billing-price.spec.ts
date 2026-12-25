import { CHURCH_ID } from "./e2e-env";
import { test, expect } from "./fixtures";

// A plan the API sends without a price. The flag release_plans_and_payments is
// on in the e2e server (playwright.config.ts).
const billing = {
  churchId: CHURCH_ID,
  plan: "FREE",
  status: "FREE",
  people: 30,
  locations: 1,
  maxPeople: 0,
  maxLocations: 1,
  currency: "PEN",
  plans: [
    {
      plan: "FREE",
      name: "Gratis",
      maxPeople: 50,
      maxLocations: 1,
      monthlyPrice: 0,
      yearlyPrice: 0,
    },
    { plan: "BASIC", name: "Básico", maxPeople: 150, maxLocations: 1 },
    { plan: "COMPLETE", name: "Completo", monthlyPrice: 99 },
  ],
};

test.describe(
  "Iglesia › Plan y pagos",
  { tag: "@story", annotation: { type: "issue", description: "#333" } },
  () => {
    test("un plan sin precio no se ofrece como gratis y el uso sobre el tope llena la barra @captura", async ({
      page,
    }) => {
      await page.route(`**/v1/organizations/${CHURCH_ID}`, (route) =>
        route.fulfill({
          json: { id: CHURCH_ID, name: "Iglesia E2E", type: "CHURCH" },
        }),
      );
      await page.route(`**/v1/organizations/${CHURCH_ID}/billing`, (route) =>
        route.fulfill({ json: billing }),
      );
      await page.goto(`/portal/${CHURCH_ID}/billing`);

      const plan = (name: string) =>
        page
          .getByRole("article")
          .filter({ has: page.getByRole("heading", { name }) });
      await expect(plan("Básico")).toContainText("Hasta 150 personas");
      await expect(plan("Básico")).not.toContainText(/Gratis|S\//);
      await expect(plan("Completo")).toContainText("S/ 99 al mes");
      await expect(plan("Completo")).not.toContainText("al año");
      await expect(page.getByText("30 de 0 personas")).toBeVisible();
      await expect(
        page.getByRole("progressbar", { name: "Personas" }),
      ).toHaveAttribute("aria-valuenow", "100");

      await test
        .info()
        .attach(
          "captura: Plan y pagos con un plan sin precio y 30 usados de 0",
          { body: await page.screenshot(), contentType: "image/png" },
        );
    });
  },
);
