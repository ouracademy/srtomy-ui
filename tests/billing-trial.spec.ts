import { CHURCH_ID, USER_NAME } from "./e2e-env";
import { test, expect } from "./fixtures";
import type { Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// The flag release_plans_and_payments is on in the e2e server
// (playwright.config.ts).
const church = { id: CHURCH_ID, name: "Iglesia E2E", type: "CHURCH" };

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
  plans: (
    [
      ["FREE", "Gratis", 0, 50, 1],
      ["BASIC", "Básico", 45, 150, 1],
      ["COMPLETE", "Completo", 99, undefined, undefined],
    ] as const
  ).map(([plan, name, monthlyPrice, maxPeople, maxLocations]) => ({
    plan,
    name,
    monthlyPrice,
    maxPeople,
    maxLocations,
  })),
};

const notice =
  "Estás probando el plan Completo: te quedan 12 días. Termina el 10 de enero.";

const mockTrialChurch = async ({ page }: { page: Page }) => {
  await page.route(`**/v1/organizations/${CHURCH_ID}`, (route) =>
    route.fulfill({ json: church }),
  );
  await page.route(`**/v1/organizations/${CHURCH_ID}/billing`, (route) =>
    route.fulfill({ json: billing }),
  );
};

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
      // Starts on a screen the fixtures give data to, so the picture is not of an error.
      await page.goto(`/portal/${CHURCH_ID}/positions`);
      await expect(
        page.getByRole("heading", { name: /Cargos/ }).first(),
      ).toBeVisible();
      await page.getByRole("button", { name: USER_NAME }).click();
      const item = page.getByRole("menuitem", { name: "Plan y pagos" });
      // Wait for the fade-in of the menu so the picture shows it whole.
      await expect(page.getByRole("menu").locator("xpath=..")).toHaveCSS(
        "opacity",
        "1",
      );
      await test.info().attach("captura: el menú que lleva a Plan y pagos", {
        body: await page.screenshot(),
        contentType: "image/png",
      });
      await item.click();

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
