import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { CHURCH_ID, NODE_ID } from "./e2e-env";
import { test, expect } from "./fixtures";

// The flag release_single_location is on in the e2e server
// (playwright.config.ts). The fixtures send no `locationCount`, so only these
// scenarios are about a church with a single location.
const story = (issue: string) => ({
  tag: "@story",
  annotation: { type: "issue", description: issue },
});

const json = (body: unknown) => ({
  status: 200,
  contentType: "application/json",
  body: JSON.stringify(body),
});

const GROUP_ID = "22222222-2222-2222-2222-222222222222";

async function mockSoleChurch(page: Page) {
  const church = {
    id: CHURCH_ID,
    name: "Iglesia Vida Nueva",
    type: "CHURCH",
    accessible: true,
    locationCount: 1,
  };
  const location = {
    id: NODE_ID,
    name: "Sede Principal",
    type: "LOCATION",
    parentId: CHURCH_ID,
    accessible: true,
  };
  const group = {
    id: GROUP_ID,
    name: "Grupo Mujeres",
    type: "GROUP",
    parentId: NODE_ID,
    accessible: true,
  };
  await page.route("**/v1/me/organizations", (route) =>
    route.fulfill(json([church, location, group])),
  );
  for (const node of [church, location, group]) {
    await page.route(`**/v1/organizations/${node.id}`, (route) =>
      route.fulfill(json(node)),
    );
  }
  await page.route("**/v1/events?**", (route) => route.fulfill(json([])));
  await page.route("**/v1/people?**", (route) =>
    route.fulfill(json({ content: [], totalElements: 0 })),
  );
}

const capture = async (page: Page, what: string) =>
  test.info().attach(`captura: ${what}`, {
    body: await page.screenshot(),
    contentType: "image/png",
  });

const switcher = (page: Page) =>
  page.getByRole("button", { name: /^Cambiar de iglesia/ }).first();

const noSeriousViolations = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(
    violations.filter(({ impact }) =>
      ["serious", "critical"].includes(impact ?? ""),
    ),
  ).toEqual([]);
};

test.describe("Portal › Iglesia de una sola sede", story("#322"), () => {
  test.beforeEach(({ page }) => mockSoleChurch(page));

  test("Mi espacio ya muestra la sede, y la lista tiene una sola fila", async ({
    page,
  }) => {
    await page.goto("/portal/me");

    await expect(switcher(page)).toHaveAccessibleName(
      /Iglesia Vida Nueva \/ Sede Principal/,
    );
    await capture(page, "Mi espacio con la sede ya elegida");
    await switcher(page).click();
    const picker = page.getByRole("dialog");
    await expect(
      picker.getByRole("link", { name: /Iglesia con una sola sede/ }),
    ).toContainText("Iglesia Vida Nueva › Sede Principal");
    await expect(
      picker.getByRole("link", { name: "Agregar otra sede" }),
    ).toBeVisible();
    // Contrast is measured once the dialog has faded in.
    await expect(page.locator(".MuiDialog-container")).toHaveCSS(
      "opacity",
      "1",
    );
    await noSeriousViolations(page);
    await capture(page, "una sola fila «Iglesia › Sede» @captura");
  });

  test("el enlace de la iglesia abre la misma página en la sede", async ({
    page,
  }) => {
    await page.goto(`/portal/${CHURCH_ID}/person?estado=MEMBER`);

    await expect(page).toHaveURL(`/portal/${NODE_ID}/person?estado=MEMBER`);
    await expect(
      page.getByRole("navigation", { name: "Ruta" }),
    ).not.toContainText("Sede Principal");
  });

  test("una dirección desconocida de la iglesia también lleva a la sede", async ({
    page,
  }) => {
    await page.goto(`/portal/${CHURCH_ID}/no-existe`);

    await expect(page).toHaveURL(`/portal/${NODE_ID}/no-existe`);
    await expect(
      page.getByRole("heading", { name: "Página no encontrada" }),
    ).toBeVisible();
  });

  test("en un grupo se lee iglesia y grupo", async ({ page }) => {
    await page.goto(`/portal/${GROUP_ID}`);

    const path = page.getByRole("navigation", { name: "Ruta" });
    await expect(path).toContainText("Iglesia Vida Nueva");
    await expect(path).toContainText("Grupo Mujeres");
    await expect(path).not.toContainText("Sede Principal");
    await capture(page, "en un grupo: iglesia y grupo");
  });

  test("los datos de la iglesia llevan su nombre y el de la sede", async ({
    page,
  }) => {
    await page.goto(`/portal/${NODE_ID}/location`);

    await expect(
      page.getByRole("heading", { name: "Datos de la iglesia" }),
    ).toBeVisible();
    await expect(page.getByLabel("Nombre de la iglesia")).toHaveValue(
      "Iglesia Vida Nueva",
    );
    await expect(page.getByLabel("Nombre de la sede")).toHaveValue(
      "Sede Principal",
    );
    await noSeriousViolations(page);
    await capture(page, "datos de la iglesia en su única sede");
  });

  test("quien administra solo la sede no ve el nombre de la iglesia ni Propietarios", async ({
    page,
  }) => {
    await page.route("**/v1/me/permissions**", (route) =>
      route.fulfill(
        json(
          route.request().url().includes(NODE_ID)
            ? ["org.read", "org.update", "members.read", "iam.read"]
            : [],
        ),
      ),
    );
    await page.goto(`/portal/${NODE_ID}/location`);
    await expect(page.getByLabel("Nombre de la sede")).toBeVisible();
    await expect(page.getByLabel("Nombre de la iglesia")).toHaveCount(0);

    await page.goto(`/portal/${NODE_ID}/positions`);
    await expect(
      page.getByRole("button", { name: "Personas con acceso" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Propietarios" }),
    ).toHaveCount(0);
  });
});

const publicPage = (body: object) => ({
  name: "Iglesia Vida Nueva",
  type: "CHURCH",
  socialLinks: {},
  team: [],
  positions: [],
  ...body,
});

test.describe("Portal › Página pública de la iglesia", story("#323"), () => {
  test("el enlace de la única sede lleva a la página de la iglesia", async ({
    page,
  }) => {
    await page.route("**/v1/public/organizations/sede", (route) =>
      route.fulfill(json(publicPage({ canonicalSlug: "iglesia" }))),
    );
    await page.route("**/v1/public/organizations/iglesia", (route) =>
      route.fulfill(
        json(
          publicPage({
            address: "Av. Los Olivos 245",
            schedule: "Domingos 10 a. m.",
          }),
        ),
      ),
    );
    await page.goto("/g/sede");

    await expect(page).toHaveURL("/g/iglesia");
    await expect(page.getByText("Dirección: Av. Los Olivos 245")).toBeVisible();
    await capture(page, "una sede: la página de la iglesia con sus datos");
  });

  test("con dos sedes la página de la iglesia las lista con su enlace", async ({
    page,
  }) => {
    await page.route("**/v1/public/organizations/iglesia", (route) =>
      route.fulfill(
        json(
          publicPage({
            locations: [
              {
                name: "Sede Norte",
                slug: "norte",
                address: "Av. Norte 1",
                schedule: "Domingos 9 a. m.",
              },
              { name: "Sede Sur", slug: "sur", address: "Av. Sur 2" },
            ],
          }),
        ),
      ),
    );
    await page.goto("/g/iglesia");

    await expect(
      page.getByRole("link", { name: "Sede Norte" }),
    ).toHaveAttribute("href", "/g/norte");
    await noSeriousViolations(page);
    await capture(
      page,
      "dos sedes: la lista en la página de la iglesia @captura",
    );
  });
});
