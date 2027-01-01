import {
  capture,
  mockChurchBilling,
  planCard,
  plans,
} from "./billing.test-utils";
import { APP_ORIGIN, AUTH0_DOMAIN, CHURCH_ID } from "./e2e-env";
import { test, expect, idToken } from "./fixtures";
import type { Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// Paying from «Plan y pagos» (ouracademy/srtomy-ui#348). The flag
// release_plans_and_payments is on in the e2e server (playwright.config.ts).

const json = (body: unknown, status = 200) => ({ status, json: body });

const freeChurch = {
  churchId: CHURCH_ID,
  plan: "FREE",
  status: "FREE",
  people: 34,
  locations: 1,
  maxPeople: 50,
  maxLocations: 1,
  currency: "PEN",
  plans,
};

// A church on the free plan that pays Básico: the gateway of the test sends it
// back to the portal, and the API answers the paid plan from the sync on.
const mockPayingChurch = async (page: Page, over: object = {}) => {
  let current: object = { ...freeChurch, ...over };
  await mockChurchBilling(page, current);
  await page.route(`**/v1/organizations/${CHURCH_ID}/billing`, async (route) =>
    route.fulfill(json(current)),
  );
  await page.route("**/v1/me/permissions**", (route) =>
    route.fulfill(json(["org.read", "billing.manage"])),
  );
  await page.route(`**/billing/checkout`, (route) =>
    route.fulfill(
      json(
        {
          invoiceId: "inv-1",
          checkoutUrl: `${APP_ORIGIN}/portal/${CHURCH_ID}/billing?pago=completado`,
          amount: 45,
          discount: 0,
          currency: "PEN",
        },
        201,
      ),
    ),
  );
  await page.route(`**/billing/sync`, (route) => {
    current = {
      ...freeChurch,
      plan: "BASIC",
      status: "ACTIVE",
      maxPeople: 150,
      paidUntil: "2027-01-28",
    };
    return route.fulfill(json(current));
  });
  await page.route(`**/billing/invoices`, (route) =>
    route.fulfill(
      json([
        {
          id: "inv-1",
          status: "PAID",
          plan: "BASIC",
          periodStart: "2026-12-29",
          periodEnd: "2027-01-28",
        },
      ]),
    ),
  );
};

const expectUsableAt = async (page: Page, include: string) => {
  const { violations } = await new AxeBuilder({ page })
    .include(include)
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(violations).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
};

test.describe(
  "Iglesia › Plan y pagos",
  { tag: "@story", annotation: { type: "issue", description: "#348" } },
  () => {
    test("la iglesia paga un mes de Básico y al volver ve su plan activo, sin repetir el aviso al recargar @captura", async ({
      page,
    }) => {
      await mockPayingChurch(page);
      await page.goto(`/portal/${CHURCH_ID}/billing`);
      const pay = planCard(page, "Básico").getByRole("button", {
        name: "Pagar un mes",
      });
      await expect(pay).toBeVisible();
      await expect(planCard(page, "Gratis").getByRole("button")).toHaveCount(0);
      await capture(page, "las tarjetas con los botones de pago", {
        fullPage: true,
      });

      await pay.click();

      const notice = page.getByRole("status").filter({ hasText: "pago" });
      await expect(notice).toHaveText(
        "Tu pago se confirmó. Tienes Básico hasta el 28 de enero.",
      );
      await expect(page).toHaveURL(`/portal/${CHURCH_ID}/billing`);
      await expect(page.getByLabel("Tu plan actual")).toContainText("Básico");
      await expect(
        planCard(page, "Básico").getByRole("button", {
          name: "Renovar un mes",
        }),
      ).toBeVisible();
      await expectUsableAt(page, "main");
      await capture(page, "el aviso del pago confirmado y el plan activo");
      // The notice is read on a phone too.
      await page.setViewportSize({ width: 360, height: 800 });
      await expectUsableAt(page, "main");

      await page.reload();
      await expect(page.getByLabel("Tu plan actual")).toContainText("Básico");
      await expect(notice).toHaveCount(0);
    });

    test("en el celular, subir a Completo muestra el descuento antes de ir a pagar @captura", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 360, height: 800 });
      await mockPayingChurch(page, {
        plan: "BASIC",
        status: "ACTIVE",
        paidUntil: "2027-01-28",
      });
      await page.route(`**/billing/checkout`, (route) =>
        route.fulfill(
          json(
            {
              invoiceId: "inv-2",
              checkoutUrl: "https://pay.e2e.local/c/2",
              amount: 70.5,
              discount: 28.5,
              currency: "PEN",
            },
            201,
          ),
        ),
      );
      await page.goto(`/portal/${CHURCH_ID}/billing`);
      const pay = planCard(page, "Completo").getByRole("button", {
        name: "Pagar un mes",
      });
      await expect(pay).toBeVisible();
      await expectUsableAt(page, "main");

      await pay.click();

      const dialog = page.getByRole("dialog", {
        name: "Tu pago tiene un descuento",
      });
      await expect(dialog).toContainText("Total a pagarS/ 70,50");
      // Wait for the fade-in so the picture shows it whole.
      await expect(dialog.locator("xpath=..")).toHaveCSS("opacity", "1");
      await expectUsableAt(page, '[role="dialog"]');
      await capture(page, "el diálogo del descuento en el celular");
      // Closing it with the keyboard goes back to the button.
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(pay).toBeFocused();
    });
  },
);

// Without a session Auth0 signs the person in again and comes back to /portal,
// from where the portal has to go on to the result of the payment.
const signInAgain = async (page: Page) => {
  await page.context().clearCookies();
  let nonce = "";
  await page.route(`**/${AUTH0_DOMAIN}/authorize**`, async (route) => {
    const asked = new URL(route.request().url());
    nonce = asked.searchParams.get("nonce") ?? "";
    const back = new URL(asked.searchParams.get("redirect_uri") ?? "");
    back.searchParams.set("code", "e2e-code");
    back.searchParams.set("state", asked.searchParams.get("state") ?? "");
    await route.fulfill({ status: 302, headers: { location: back.href } });
  });
  await page.route(`**/${AUTH0_DOMAIN}/oauth/token`, (route) =>
    route.fulfill(json(idToken(nonce))),
  );
};

test.describe(
  "Iglesia › Plan y pagos",
  { tag: "@story", annotation: { type: "issue", description: "#348" } },
  () => {
    test("quien tiene que iniciar sesión otra vez al volver de pagar ve el resultado del pago", async ({
      page,
    }) => {
      await mockPayingChurch(page);
      await signInAgain(page);
      // The payment screen is slower to load than the list of churches.
      await page.route(`**/portal/${CHURCH_ID}/billing**`, async (route) => {
        if (route.request().headers().rsc) {
          await new Promise((done) => setTimeout(done, 1500));
        }
        await route.fallback();
      });

      await page.goto(`/portal/${CHURCH_ID}/billing?pago=cancelado`);

      await expect(
        page.getByRole("status").filter({ hasText: "cobró" }),
      ).toHaveText("No se cobró nada y tu plan no cambió.");
      await expect(page).toHaveURL(`/portal/${CHURCH_ID}/billing`);
    });
  },
);
