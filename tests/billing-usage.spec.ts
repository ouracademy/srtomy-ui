import { mockChurchBilling, plans } from "./billing.test-utils";
import { CHURCH_ID, USER_NAME } from "./e2e-env";
import { test, expect } from "./fixtures";
import type { Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// The flag release_plans_and_payments is on in the e2e server
// (playwright.config.ts).

const reminders: Record<string, number> = {
  FREE: 0,
  BASIC: 50,
  COMPLETE: 400,
};

// A church on the free plan, as srtomy-api answers it.
const billing = {
  churchId: CHURCH_ID,
  plan: "FREE",
  status: "FREE",
  people: 34,
  locations: 1,
  maxPeople: 50,
  maxLocations: 1,
  aiMessages: 3,
  maxAiMessages: 20,
  whatsappReminders: 0,
  maxWhatsappReminders: 0,
  currency: "PEN",
  plans: plans.map((plan) => ({
    ...plan,
    whatsappReminders: reminders[plan.plan],
  })),
};

const usage = (page: Page) => page.getByLabel("Tu plan actual");

const planCard = (page: Page, name: string) =>
  page
    .getByRole("article")
    .filter({ has: page.getByRole("heading", { name }) });

const expectNoViolations = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page })
    .include("main")
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(violations).toEqual([]);
};

test.describe(
  "Iglesia › Plan y pagos",
  { tag: "@story", annotation: { type: "issue", description: "#337" } },
  () => {
    test("la iglesia ve lo que usó este mes de sus mensajes y recordatorios, y cuántos recordatorios trae cada plan @captura", async ({
      page,
    }) => {
      await mockChurchBilling(page, billing);
      // Tall enough for the picture to reach the cards of the plans.
      await page.setViewportSize({ width: 1280, height: 1000 });
      await page.goto(`/portal/${CHURCH_ID}`);
      await page.getByRole("button", { name: USER_NAME }).click();
      const entry = page.getByRole("menuitem", { name: "Plan y pagos" });
      // Wait for the menu to finish its fade-in so the picture shows it whole.
      await expect(page.getByRole("menu").locator("xpath=..")).toHaveCSS(
        "opacity",
        "1",
      );
      await test
        .info()
        .attach("captura: «Plan y pagos» en el menú de usuario", {
          body: await page.screenshot(),
          contentType: "image/png",
        });
      await entry.click();

      await expect(usage(page)).toContainText("3 de 20 mensajes");
      await expect(usage(page)).toContainText("0 de 0 recordatorios");
      await expect(planCard(page, "Gratis")).toContainText("Sin recordatorios");
      await expect(planCard(page, "Básico")).toContainText(
        "50 recordatorios por WhatsApp al mes",
      );
      await expect(planCard(page, "Completo")).toContainText(
        "400 recordatorios por WhatsApp al mes",
      );
      await expectNoViolations(page);
    });

    test("al acabar la prueba, en el celular se ven los recordatorios ya usados sobre un tope de 0 y los mensajes agotados @captura", async ({
      page,
    }) => {
      await mockChurchBilling(page, {
        ...billing,
        aiMessages: 20,
        whatsappReminders: 30,
      });
      await page.setViewportSize({ width: 360, height: 900 });
      await page.goto(`/portal/${CHURCH_ID}/billing`);

      await expect(usage(page)).toContainText("20 de 20 mensajes");
      await expect(usage(page)).toContainText("30 de 0 recordatorios");
      await expect(
        page.getByRole("progressbar", {
          name: "Recordatorios por WhatsApp este mes",
        }),
      ).toHaveAttribute("aria-valuenow", "100");
      await expectNoViolations(page);
    });
  },
);
