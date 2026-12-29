import { mockChurchBilling, plans } from "./billing.test-utils";
import { CHURCH_ID } from "./e2e-env";
import { test, expect } from "./fixtures";
import type { Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// The flag release_plans_and_payments is on in the e2e server
// (playwright.config.ts).

// A church on its fourth day of the trial.
const billing = {
  churchId: CHURCH_ID,
  plan: "COMPLETE",
  status: "TRIAL",
  endsOn: "2027-01-10",
  daysLeft: 12,
  people: 34,
  locations: 1,
  currency: "PEN",
  plans,
};

const notice =
  "Estás probando el plan Completo: te quedan 12 días. Termina el 10 de enero.";

const mockTrialChurch = async ({ page }: { page: Page }) =>
  mockChurchBilling(page, billing);

// Not the role alone: the «Compiling...» badge of the dev server is a status too.
const trialNotice = (page: Page) =>
  page.getByRole("status").filter({ hasText: "Estás probando" });

test.describe(
  "Iglesia › Plan y pagos",
  { tag: "@story", annotation: { type: "issue", description: "#336" } },
  () => {
    test.beforeEach(mockTrialChurch);

    test("la iglesia en prueba ve arriba de su plan cuántos días le quedan y el último día @captura", async ({
      page,
    }) => {
      await page.goto(`/portal/${CHURCH_ID}/billing`);

      await expect(trialNotice(page)).toHaveText(notice);
      await expect(page.getByLabel("Tu plan actual")).toContainText("Completo");

      const { violations } = await new AxeBuilder({ page })
        .include("main")
        .withTags(["wcag2a", "wcag2aa"])
        .analyze();
      expect(violations).toEqual([]);
    });

    test("en el celular el aviso de la prueba se lee completo @captura", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto(`/portal/${CHURCH_ID}/billing`);

      const status = trialNotice(page);
      await expect(status).toHaveText(notice);
      await expect(status).toBeInViewport({ ratio: 1 });
      // Nothing cut off inside the notice either.
      expect(
        await status.evaluate((el) =>
          [el, ...el.querySelectorAll("*")].every(
            (node) => node.scrollWidth <= node.clientWidth + 1,
          ),
        ),
      ).toBe(true);
    });
  },
);
