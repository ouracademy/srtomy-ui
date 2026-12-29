import { CHURCH_ID } from "./e2e-env";
import { test } from "./fixtures";
import type { Page } from "@playwright/test";

// The API the stories of the plans intercept (billing.spec.ts, plan-limit.spec.ts).
export const json = (body: unknown, status = 200) => ({
  status,
  contentType: "application/json",
  body: JSON.stringify(body),
});

export const freeChurch = {
  churchId: CHURCH_ID,
  plan: "FREE",
  status: "FREE",
  people: 50,
  locations: 1,
  maxPeople: 50,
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
  ],
};

export const mockFreeChurch = async ({ page }: { page: Page }) => {
  await page.route(`**/v1/organizations/${CHURCH_ID}`, (route) =>
    route.fulfill(json({ id: CHURCH_ID, name: "Iglesia E2E", type: "CHURCH" })),
  );
  await page.route(`**/v1/organizations/${CHURCH_ID}/billing`, (route) =>
    route.fulfill(json(freeChurch)),
  );
};

export const capture = async (page: Page, what: string) =>
  test.info().attach(`captura: ${what}`, {
    body: await page.screenshot(),
    contentType: "image/png",
  });

export const paymentRequired = (detail: string, code: string) =>
  json({ status: 402, title: "Payment Required", detail, code }, 402);
