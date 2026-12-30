import { CHURCH_ID } from "./e2e-env";
import { test } from "./fixtures";
import type { Page } from "@playwright/test";

// What the specs of «Plan y pagos» share: the three plans and the church that
// srtomy-api answers with.
export const plans = [
  {
    plan: "FREE",
    name: "Gratis",
    maxPeople: 50,
    maxLocations: 1,
    monthlyPrice: 0,
    yearlyPrice: 0,
  },
  {
    plan: "BASIC",
    name: "Básico",
    maxPeople: 150,
    maxLocations: 1,
    monthlyPrice: 45,
    yearlyPrice: 450,
  },
  {
    plan: "COMPLETE",
    name: "Completo",
    monthlyPrice: 99,
    yearlyPrice: 990,
  },
];

export const mockChurchBilling = async (page: Page, billing: object) => {
  await page.route(`**/v1/organizations/${CHURCH_ID}`, (route) =>
    route.fulfill({
      json: { id: CHURCH_ID, name: "Iglesia E2E", type: "CHURCH" },
    }),
  );
  await page.route(`**/v1/organizations/${CHURCH_ID}/billing`, (route) =>
    route.fulfill({ json: billing }),
  );
};

export const planCard = (page: Page, name: string) =>
  page
    .getByRole("article")
    .filter({ has: page.getByRole("heading", { name }) });

export const capture = async (
  page: Page,
  what: string,
  { fullPage = false } = {},
) =>
  test.info().attach(`captura: ${what}`, {
    body: await page.screenshot({ fullPage }),
    contentType: "image/png",
  });
