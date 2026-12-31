import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { CHURCH_ID, NODE_ID } from "./e2e-env";
import { test, expect } from "./fixtures";

// The flag release_single_location is on in the e2e server
// (playwright.config.ts). The fixtures send no `locationCount`, so only these
// scenarios are about a church that says how many locations it has.
const json = (body: unknown) => ({
  status: 200,
  contentType: "application/json",
  body: JSON.stringify(body),
});

const GROUP_ID = "22222222-2222-2222-2222-222222222222";
const NORTH_ID = "33333333-3333-3333-3333-333333333333";

const church = (locationCount: number) => ({
  id: CHURCH_ID,
  name: "Iglesia Vida Nueva",
  type: "CHURCH",
  accessible: true,
  locationCount,
});
const location = {
  id: NODE_ID,
  name: "Sede Principal",
  type: "LOCATION",
  parentId: CHURCH_ID,
  accessible: true,
};
const north = { ...location, id: NORTH_ID, name: "Sede Norte" };
const group = {
  id: GROUP_ID,
  name: "Grupo Mujeres",
  type: "GROUP",
  parentId: NODE_ID,
  accessible: true,
};

async function mockChurch(page: Page, locations: 1 | 2) {
  const nodes = [
    church(locations),
    location,
    group,
    ...(locations === 2 ? [north] : []),
  ];
  await page.route("**/v1/me/organizations", (route) =>
    route.fulfill(json(nodes)),
  );
  for (const node of nodes) {
    await page.route(`**/v1/organizations/${node.id}`, (route) =>
      route.fulfill(json(node)),
    );
  }
  await page.route("**/v1/me/permissions**", (route) =>
    route.fulfill(
      json([
        "org.read",
        "org.update",
        "org.create_child",
        "members.read",
        "members.write",
        "members.delete",
        "events.read",
        "iam.read",
        "iam.manage",
        "billing.manage",
      ]),
    ),
  );
  await page.route("**/v1/organizations/*/access", (route) =>
    route.fulfill(
      json([
        {
          bindingId: "b1",
          source: "DIRECT",
          userId: "e2e-user",
          email: "e2e@example.com",
          organizationId: CHURCH_ID,
          inherited: true,
        },
      ]),
    ),
  );
  await page.route("**/v1/events?**", (route) => route.fulfill(json([])));
  await page.route("**/v1/people?**", (route) =>
    route.fulfill(
      json({
        content: [
          {
            id: "person-1",
            fullName: "Ana Díaz",
            memberState: "MEMBER",
          },
        ],
        totalElements: 1,
      }),
    ),
  );
}

const capture = async (page: Page, what: string) =>
  test.info().attach(`captura: ${what}`, {
    // Without the fade of a menu, which would photograph it half drawn.
    body: await page.screenshot({ animations: "disabled" }),
    contentType: "image/png",
  });

const switcher = (page: Page) =>
  page.getByRole("button", { name: /^Cambiar de iglesia/ }).first();

const places = (page: Page) =>
  page.getByRole("list", { name: "Iglesias, sedes y grupos" });

const noSeriousViolations = async (page: Page) => {
  // Contrast is measured once the dialog has faded in.
  await expect(page.locator(".MuiDialog-container")).toHaveCSS("opacity", "1");
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(
    violations.filter(({ impact }) =>
      ["serious", "critical"].includes(impact ?? ""),
    ),
  ).toEqual([]);
};

test.describe(
  "Portal › Iglesia de una sola sede",
  { tag: "@story", annotation: { type: "issue", description: "#322" } },
  () => {
    test(
      "con una sede el enlace de la iglesia abre la sede y el selector muestra solo esa sede",
      { tag: "@captura" },
      async ({ page }) => {
        await mockChurch(page, 1);

        await page.goto(`/portal/${CHURCH_ID}/location`);
        await expect(page).toHaveURL(`/portal/${NODE_ID}/location`);
        await expect(page.getByLabel("Nombre de la iglesia")).toHaveValue(
          "Iglesia Vida Nueva",
        );
        await expect(page.getByLabel("Nombre de la sede")).toHaveValue(
          "Sede Principal",
        );
        await capture(
          page,
          "el enlace de la iglesia abre los datos de la sede, con el nombre de la iglesia",
        );

        await page.goto(`/portal/${NODE_ID}/positions`);
        await page.getByRole("button", { name: "Propietarios" }).click();
        await expect(
          page.getByRole("button", { name: "Agregar Propietario" }),
        ).toBeVisible();
        await capture(page, "Propietarios de la iglesia desde la sede");

        await page.getByRole("button", { name: "E2E User" }).click();
        await expect(
          page.getByRole("menuitem", { name: "Plan y pagos" }),
        ).toBeVisible();
        await capture(page, "«Plan y pagos» desde la sede");
        await page.keyboard.press("Escape");

        await switcher(page).click();
        await expect(places(page).getByRole("link")).toHaveCount(1);
        await expect(places(page).getByRole("link")).toContainText(
          "Sede PrincipalIglesia Vida Nueva",
        );
        await expect(
          page.getByRole("link", { name: "Agregar otra sede" }),
        ).toBeVisible();
        await noSeriousViolations(page);
      },
    );

    test(
      "con dos sedes se listan y aparte, abajo, «Iglesia»",
      { tag: "@captura" },
      async ({ page }) => {
        await mockChurch(page, 2);

        await page.goto(`/portal/${CHURCH_ID}/location`);
        await expect(page.getByLabel(/^Nombre/)).toHaveValue(
          "Iglesia Vida Nueva",
        );
        await switcher(page).click();

        const rows = places(page).getByRole("link");
        await expect(rows).toHaveText([
          /^Sede Norte/,
          /^Sede Principal/,
          /^Grupo Mujeres/,
          "IglesiaIglesia Vida Nueva",
        ]);
        await expect(
          places(page)
            .getByRole("listitem")
            .filter({ hasText: "Iglesia" })
            .last(),
        ).toHaveCSS("border-top-style", "solid");
        await expect(page).toHaveURL(`/portal/${CHURCH_ID}/location`);
        await noSeriousViolations(page);
      },
    );

    test("el enlace de la iglesia conserva la página y sus parámetros", async ({
      page,
    }) => {
      await mockChurch(page, 1);

      await page.goto(`/portal/${CHURCH_ID}/person?estado=MEMBER`);

      await expect(page).toHaveURL(`/portal/${NODE_ID}/person?estado=MEMBER`);
    });

    test("una dirección desconocida de la iglesia también lleva a la sede", async ({
      page,
    }) => {
      await mockChurch(page, 1);

      await page.goto(`/portal/${CHURCH_ID}/no-existe`);

      await expect(page).toHaveURL(`/portal/${NODE_ID}/no-existe`);
      await expect(
        page.getByRole("heading", { name: "Página no encontrada" }),
      ).toBeVisible();
    });

    test("eliminar a una persona dice que sale de la iglesia", async ({
      page,
    }) => {
      await mockChurch(page, 1);
      await page.route("**/v1/people/person-1?**", (route) =>
        route.fulfill({ status: 204 }),
      );
      await page.goto(`/portal/${NODE_ID}/person`);

      await page
        .getByRole("button", { name: "Acciones para Ana Díaz" })
        .click();
      await page.getByRole("menuitem", { name: "Eliminar" }).click();
      await expect(
        page.getByRole("heading", {
          name: "Eliminar a Ana Díaz de la iglesia",
        }),
      ).toBeVisible();
      const request = page.waitForRequest((sent) => sent.method() === "DELETE");
      await page.getByRole("button", { name: "Eliminar" }).click();

      expect((await request).url()).toContain(`organizationId=${NODE_ID}`);
    });

    test("al registrar la segunda sede vuelve la vista de dos sedes", async ({
      page,
    }) => {
      await mockChurch(page, 1);
      let parentId: unknown;
      await page.route("**/v1/organizations/locations", async (route) => {
        parentId = route.request().postDataJSON().parentId;
        // From now on the API answers with both locations.
        await mockChurch(page, 2);
        await route.fulfill(json(north));
      });
      await page.goto(`/portal/${NODE_ID}`);
      await switcher(page).click();
      await page.getByRole("link", { name: "Agregar otra sede" }).click();

      await page.getByLabel(/^Nombre/).fill("Sede Norte");
      await page.getByRole("button", { name: "Guardar" }).click();

      await expect(page).toHaveURL(`/portal/${CHURCH_ID}/groups`);
      expect(parentId).toBe(CHURCH_ID);
    });
  },
);
