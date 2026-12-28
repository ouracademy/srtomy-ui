import { CHURCH_ID, NODE_ID } from "./e2e-env";
import { test, expect } from "./fixtures";
import type { Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// The bell with the flag release_notifications, on in the e2e server
// (playwright.config.ts).

const json = (body: unknown) => ({
  status: 200,
  contentType: "application/json",
  body: JSON.stringify(body),
});

const accepted = {
  id: "22222222-2222-2222-2222-222222222222",
  type: "INVITATION_ACCEPTED",
  title: "Invitación aceptada",
  text: "Ana Díaz aceptó tu invitación a Sede Central.",
  createdAt: "2030-02-02T19:00:00Z",
  read: false,
  target: { screen: "ORGANIZATION", organizationId: NODE_ID },
};
const older = {
  ...accepted,
  id: "33333333-3333-3333-3333-333333333333",
  text: "Luis Rojas aceptó tu invitación a Iglesia E2E.",
  createdAt: "2030-01-10T15:00:00Z",
  target: { screen: "ORGANIZATION", organizationId: CHURCH_ID },
};

// An API that remembers what was read.
const mockNotices = async (page: Page) => {
  let notices = [accepted, older];
  const read = (matches: (id: string) => boolean) => {
    notices = notices.map((notice) =>
      matches(notice.id) ? { ...notice, read: true } : notice,
    );
  };
  await page.route("**/v1/me/notifications**", (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith("/unread-count")) {
      return route.fulfill(
        json({ count: notices.filter((notice) => !notice.read).length }),
      );
    }
    if (route.request().method() === "POST") {
      read((id) => path.endsWith("/read-all") || path.includes(id));
      return route.fulfill({ status: 204 });
    }
    return route.fulfill(json({ content: notices }));
  });
};

// Its fade-in: axe and the pictures need the panel whole.
const shown = (page: Page) =>
  expect(page.getByRole("dialog", { name: "Avisos" })).toHaveCSS(
    "opacity",
    "1",
  );

const capture = async (page: Page, what: string) => {
  await shown(page);
  await test.info().attach(`captura: ${what}`, {
    body: await page.screenshot(),
    contentType: "image/png",
  });
};

test.describe(
  "Notificaciones › Centro de avisos",
  { tag: "@story", annotation: { type: "issue", description: "#311" } },
  () => {
    test("quien tiene avisos sin leer abre uno, llega a su destino y marca el resto como leído @captura", async ({
      page,
    }) => {
      await mockNotices(page);
      await page.goto("/portal/me");

      await page.getByRole("button", { name: "Avisos: 2 sin leer" }).click();
      const panel = page.getByRole("dialog", { name: "Avisos" });
      await expect(panel).toContainText(older.text);
      await shown(page);
      const { violations } = await new AxeBuilder({ page })
        .include('[role="dialog"]')
        .withTags(["wcag2a", "wcag2aa"])
        .analyze();
      expect(violations).toEqual([]);
      await capture(page, "la campana con dos avisos sin leer");

      await page.getByRole("link", { name: new RegExp(accepted.text) }).click();
      await expect(page).toHaveURL(`/portal/${NODE_ID}`);

      await page.getByRole("button", { name: "Avisos: 1 sin leer" }).click();
      await page
        .getByRole("button", { name: "Marcar todo como leído" })
        .click();
      await expect(panel.getByText("Nuevo")).toHaveCount(0);
      await capture(page, "los avisos después de «Marcar todo como leído»");
      await page.keyboard.press("Escape");
      await expect(
        page.getByRole("button", { name: "Avisos", exact: true }),
      ).toBeVisible();
    });
  },
);
