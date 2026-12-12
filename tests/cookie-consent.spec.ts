import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { test, expect } from "./fixtures";

const story = {
  tag: "@story",
  annotation: { type: "issue", description: "#240" },
};

const GTM = "**/www.googletagmanager.com/**";

// Answers Google Tag Manager with an empty script (no test calls the network) and counts the
// requests that reach it, so a test can say the tag was or was not loaded.
async function watchTagManager(page: Page) {
  const requests: string[] = [];
  await page.route(GTM, (route) => {
    requests.push(route.request().url());
    return route.fulfill({ contentType: "text/javascript", body: "" });
  });
  return requests;
}

const banner = (page: Page) =>
  page.getByRole("region", { name: "Aviso de cookies" });

const tagScripts = (page: Page) =>
  page.locator('script[src*="googletagmanager.com"]');

test.describe("Portal › Consentimiento de cookies", story, () => {
  test.use({ cookieConsent: null });

  test("en la primera visita no carga Google Tag Manager y muestra el aviso @captura", async ({
    page,
  }) => {
    const requests = await watchTagManager(page);

    await page.goto("/");

    await expect(banner(page)).toBeVisible();
    await expect(tagScripts(page)).toHaveCount(0);
    expect(requests).toEqual([]);
  });

  test("al aceptar carga Google Tag Manager, y si luego lo rechaza desde «Cookies» ya no lo carga", async ({
    page,
  }) => {
    const requests = await watchTagManager(page);
    await page.goto("/");

    const loaded = page.waitForRequest(GTM);
    await banner(page).getByRole("button", { name: "Aceptar" }).click();
    await loaded;
    await expect(banner(page)).toBeHidden();

    await page
      .getByRole("contentinfo")
      .getByRole("button", { name: "Cookies" })
      .click();
    await banner(page).getByRole("button", { name: "Rechazar" }).click();
    requests.length = 0;
    await page.reload();

    await expect(page.getByRole("main")).toBeVisible();
    await expect(banner(page)).toBeHidden();
    await expect(tagScripts(page)).toHaveCount(0);
    expect(requests).toEqual([]);
  });

  test("al rechazar no carga Google Tag Manager, tampoco al recargar", async ({
    page,
  }) => {
    const requests = await watchTagManager(page);
    await page.goto("/");

    await banner(page).getByRole("button", { name: "Rechazar" }).click();
    await expect(banner(page)).toBeHidden();
    await page.reload();

    await expect(page.getByRole("main")).toBeVisible();
    await expect(banner(page)).toBeHidden();
    await expect(tagScripts(page)).toHaveCount(0);
    expect(requests).toEqual([]);
  });

  test("el aviso no tiene violaciones graves", async ({ page }) => {
    await watchTagManager(page);
    await page.goto("/");
    await banner(page).waitFor();

    const { violations } = await new AxeBuilder({ page })
      .include('[aria-label="Aviso de cookies"]')
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();

    expect(
      violations.filter((v) =>
        ["serious", "critical"].includes(v.impact ?? ""),
      ),
    ).toEqual([]);
  });
});

test.describe("Portal › Consentimiento de cookies", story, () => {
  test.use({ cookieConsent: null, viewport: { width: 390, height: 844 } });

  test("en el celular el aviso deja usar la página de atrás @captura", async ({
    page,
  }) => {
    await watchTagManager(page);
    await page.goto("/");
    await expect(banner(page)).toBeVisible();

    await page
      .getByRole("contentinfo")
      .getByRole("link", { name: "Términos y condiciones" })
      .click();

    await expect(page).toHaveURL(/\/terms-conditions$/);
    await expect(banner(page)).toBeVisible();
  });
});
