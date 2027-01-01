import {
  capture,
  mockChurchBilling,
  planCard,
  plans,
} from "./billing.test-utils";
import { APP_ORIGIN, CHURCH_ID, NODE_ID, USER_NAME } from "./e2e-env";
import { test, expect } from "./fixtures";
import type { Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// The plan screen is from ouracademy/srtomy-api#212 and the dialog of a limit
// from ouracademy/srtomy-ui#303. The flag release_plans_and_payments is on in the e2e server
// (playwright.config.ts).
const story = {
  tag: "@story",
  annotation: { type: "issue", description: "#212" },
};

const json = (body: unknown, status = 200) => ({
  status,
  contentType: "application/json",
  body: JSON.stringify(body),
});

const freeChurch = {
  churchId: CHURCH_ID,
  plan: "FREE",
  status: "FREE",
  people: 50,
  locations: 1,
  maxPeople: 50,
  maxLocations: 1,
  currency: "PEN",
  plans,
};

const mockFreeChurch = async ({ page }: { page: Page }) =>
  mockChurchBilling(page, freeChurch);

// What the API leaves out of a plan that has no such price.
const withoutPrices: Record<string, object> = {
  BASIC: { monthlyPrice: undefined, yearlyPrice: undefined },
  COMPLETE: { yearlyPrice: undefined },
};

test.describe("Iglesia › Plan y pagos", story, () => {
  test.beforeEach(mockFreeChurch);

  test("la iglesia gratis ve su plan, lo que usa contra los topes y los tres planes con su precio", async ({
    page,
  }) => {
    await page.goto(`/portal/${CHURCH_ID}`);
    await page.getByRole("button", { name: USER_NAME }).click();
    await page.getByRole("menuitem", { name: "Plan y pagos" }).click();

    await expect(page).toHaveURL(`/portal/${CHURCH_ID}/billing`);
    await expect(page.getByLabel("Tu plan actual")).toContainText("Gratis");
    await expect(page.getByText("50 de 50 personas")).toBeVisible();
    await expect(page.getByText("1 de 1 sede")).toBeVisible();

    await expect(page.getByRole("article")).toHaveCount(3);
    await expect(planCard(page, "Básico")).toContainText("S/ 45 al mes");
    await expect(planCard(page, "Básico")).toContainText("S/ 450 al año");
    await expect(planCard(page, "Completo")).toContainText("S/ 99 al mes");
    await expect(planCard(page, "Completo")).toContainText("S/ 990 al año");
    await expect(page.getByRole("button", { name: /pagar/i })).toHaveCount(0);

    await test
      .info()
      .attach("captura: Plan y pagos de una iglesia gratis con sus topes", {
        body: await page.screenshot(),
        contentType: "image/png",
      });
  });

  // ouracademy/srtomy-ui#333
  test("un plan sin precio no se ofrece como gratis @captura", async ({
    page,
  }) => {
    await page.route(`**/v1/organizations/${CHURCH_ID}/billing`, (route) =>
      route.fulfill(
        json({
          ...freeChurch,
          people: 30,
          plans: freeChurch.plans.map((plan) => ({
            ...plan,
            ...withoutPrices[plan.plan],
          })),
        }),
      ),
    );
    await page.goto(`/portal/${CHURCH_ID}/billing`);

    await expect(page.getByText("30 de 50 personas")).toBeVisible();
    await expect(planCard(page, "Básico")).toContainText("Hasta 150 personas");
    await expect(planCard(page, "Básico")).not.toContainText(/Gratis|S\//);
    await expect(planCard(page, "Completo")).toContainText("S/ 99 al mes");
    await expect(planCard(page, "Completo")).not.toContainText("al año");

    await capture(page, "Plan y pagos con un plan sin precio");
  });

  test("«Plan y pagos» está en el menú de usuario, debajo de Perfil, y ya no en el menú lateral", async ({
    page,
  }) => {
    // On a screen that loads with its data mocked, so the picture is not of an error.
    await page.goto(`/portal/${CHURCH_ID}/billing`);
    await expect(page.getByLabel("Tu plan actual")).toContainText("Gratis");
    await expect(page.getByRole("link", { name: "Personas" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Plan y pagos" })).toHaveCount(
      0,
    );

    await page.getByRole("button", { name: USER_NAME }).click();
    await expect(page.getByRole("menuitem")).toHaveText([
      "Mi espacio",
      "Perfil",
      "Plan y pagos",
      "Cerrar sesión",
    ]);
    // Wait for the menu to finish its fade-in so the picture shows it whole.
    await expect(page.getByRole("menu").locator("xpath=..")).toHaveCSS(
      "opacity",
      "1",
    );
    await test
      .info()
      .attach(
        "captura: el menú de usuario con «Plan y pagos» y el menú lateral sin ella",
        {
          body: await page.screenshot(),
          contentType: "image/png",
        },
      );
  });

  test("en una sede el menú de usuario no ofrece «Plan y pagos»", async ({
    page,
  }) => {
    await page.goto(`/portal/${NODE_ID}`);
    await page.getByRole("button", { name: USER_NAME }).click();

    await expect(page.getByRole("menuitem", { name: "Perfil" })).toBeVisible();
    await expect(
      page.getByRole("menuitem", { name: "Plan y pagos" }),
    ).toHaveCount(0);
  });
});

const reason =
  "El plan Gratis incluye hasta 50 personas. Pasa al plan Básico para tener más.";

// The church of 50 people on the free plan registers one more.
const registerPerson51 = async (page: Page) => {
  const uncaught: string[] = [];
  page.on("pageerror", (error) => uncaught.push(error.message));
  await page.route("**/v1/people/matches**", (route) =>
    route.fulfill(json([])),
  );
  await page.route("**/v1/people", (route) =>
    route.fulfill(
      json(
        {
          status: 402,
          title: "Payment Required",
          detail: reason,
          code: "limit.people",
        },
        402,
      ),
    ),
  );
  await page.goto(`/portal/${CHURCH_ID}/person/create`);
  await page.getByRole("textbox", { name: /^Nombre/ }).fill("Rosa");
  await page.getByRole("textbox", { name: /Apellido/ }).fill("Quispe");
  await page.getByRole("button", { name: "Guardar" }).click();

  const dialog = page.getByRole("dialog", {
    name: "Llegaste al tope de tu plan",
  });
  await expect(dialog).toContainText(reason);
  await expect(dialog).toContainText("Plan Básico");
  await expect(dialog).toContainText("S/ 45 al mes o S/ 450 al año");
  // Wait for the fade-in so the picture shows it whole.
  await expect(dialog.locator("xpath=..")).toHaveCSS("opacity", "1");
  expect(uncaught).toEqual([]);
  return dialog;
};

test.describe(
  "Iglesia › Plan y pagos",
  { tag: "@story", annotation: { type: "issue", description: "#303" } },
  () => {
    test.beforeEach(mockFreeChurch);

    test("al registrar a la persona 51 un diálogo dice el motivo, el plan que lo resuelve con su precio y lleva a Plan y pagos @captura", async ({
      page,
    }) => {
      await page.route("**/v1/me/permissions**", (route) =>
        route.fulfill(
          json(["org.read", "members.read", "members.write", "billing.manage"]),
        ),
      );
      const dialog = await registerPerson51(page);

      const { violations } = await new AxeBuilder({ page })
        .include('[role="dialog"]')
        .withTags(["wcag2a", "wcag2aa"])
        .analyze();
      expect(violations).toEqual([]);
      await capture(page, "el diálogo del tope de personas con el plan Básico");

      // Closing it leaves what was typed and goes back to the button.
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(page.getByRole("textbox", { name: /^Nombre/ })).toHaveValue(
        "Rosa",
      );
      await expect(page.getByRole("button", { name: "Guardar" })).toBeFocused();

      await page.getByRole("button", { name: "Guardar" }).click();
      await dialog.getByRole("link", { name: "Ver planes" }).click();
      await expect(page).toHaveURL(`/portal/${CHURCH_ID}/billing`);
      await expect(page.getByLabel("Tu plan actual")).toContainText("Gratis");
      await expect(dialog).toBeHidden();
      await capture(page, "«Plan y pagos» después de «Ver planes»");
    });

    test("quien no administra los pagos ve el motivo y a quién pedirlo, sin botón de pago @captura", async ({
      page,
    }) => {
      await page.route("**/v1/me/permissions**", (route) =>
        route.fulfill(json(["org.read", "members.read", "members.write"])),
      );
      const dialog = await registerPerson51(page);

      await expect(dialog).toContainText(
        "Pide a un administrador de tu iglesia que cambie de plan",
      );
      await expect(
        dialog.getByRole("link", { name: "Ver planes" }),
      ).toHaveCount(0);
      await expect(
        dialog.getByRole("button", { name: "Ahora no" }),
      ).toBeVisible();
      await capture(page, "el diálogo de quien no administra los pagos");
    });
  },
);

// A church on the free plan that pays Básico: the gateway of the test sends it
// back to the portal, and the API answers the paid plan from the sync on.
const mockPayingChurch = async (page: Page, over: object = {}) => {
  let current: object = { ...freeChurch, people: 34, ...over };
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
      people: 34,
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
    });
  },
);
