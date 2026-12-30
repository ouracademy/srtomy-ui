import { mockChurchBilling, plans } from "./billing.test-utils";
import { CHURCH_ID } from "./e2e-env";
import { test, expect } from "./fixtures";
import type { Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// The flag release_plans_and_payments is on in the e2e server
// (playwright.config.ts).

const included: Record<string, string[]> = {
  FREE: [],
  BASIC: ["CHURCH_FEATURES"],
  COMPLETE: ["CHURCH_FEATURES", "EXCEL_EXPORT"],
};

// The church on `plan`, which may use what that plan includes.
const billingOn = (plan: "FREE" | "COMPLETE") => ({
  churchId: CHURCH_ID,
  plan,
  status: plan === "FREE" ? "FREE" : "ACTIVE",
  people: 34,
  locations: 1,
  // Completo has no maximum, so the API leaves these out.
  maxPeople: plan === "FREE" ? 50 : undefined,
  maxLocations: plan === "FREE" ? 1 : undefined,
  currency: "PEN",
  plans: plans.map((each) => ({
    ...each,
    includedFeatures: included[each.plan],
  })),
  features: [
    ["EXCEL_EXPORT", "Exportar a Excel"],
    ["CHURCH_FEATURES", "Funciones de iglesia"],
    ["OWN_NUMBER", "Número propio de WhatsApp"],
  ].map(([feature = "", name]) => ({
    feature,
    name,
    included: included[plan]?.includes(feature),
  })),
});

const usable = (page: Page) =>
  page.getByRole("region", { name: "Tu iglesia puede usar" });

const completeCard = (page: Page) =>
  page
    .getByRole("article")
    .filter({ has: page.getByRole("heading", { name: "Completo" }) });

const openBilling = async (page: Page, plan: "FREE" | "COMPLETE") => {
  await mockChurchBilling(page, billingOn(plan));
  await page.goto(`/portal/${CHURCH_ID}/billing`);
  await expect(completeCard(page).getByRole("listitem")).toContainText([
    "Personas sin límite",
    "Sedes sin límite",
    "Exportar a ExcelIncluida",
    "Funciones de iglesiaIncluida",
    "Número propio de WhatsAppNo incluida",
  ]);
  const { violations } = await new AxeBuilder({ page })
    .include("main")
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(violations).toEqual([]);
};

// The whole screen: the cards are below the fold.
const capture = async (page: Page, what: string) =>
  test.info().attach(`captura: ${what}`, {
    body: await page.screenshot({ fullPage: true }),
    contentType: "image/png",
  });

test.describe(
  "Iglesia › Plan y pagos",
  { tag: "@story", annotation: { type: "issue", description: "#335" } },
  () => {
    test("la iglesia gratis ve qué funciones no puede usar y cuáles incluye cada plan @captura", async ({
      page,
    }) => {
      await openBilling(page, "FREE");

      await expect(usable(page).getByRole("listitem")).toHaveText([
        "Exportar a ExcelNo incluida",
        "Funciones de iglesiaNo incluida",
        "Número propio de WhatsAppNo incluida",
      ]);
      await capture(page, "Plan y pagos en Gratis con las funciones");
    });

    test("la iglesia en Completo ve las funciones que puede usar y que el número propio va aparte @captura", async ({
      page,
    }) => {
      await openBilling(page, "COMPLETE");

      await expect(usable(page).getByRole("listitem")).toHaveText([
        "Exportar a ExcelIncluida",
        "Funciones de iglesiaIncluida",
        "Número propio de WhatsAppNo incluida",
      ]);
      await capture(page, "Plan y pagos en Completo con las funciones");
    });
  },
);
