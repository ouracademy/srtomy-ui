import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { test, expect } from "./fixtures";

// The API sends `canonicalSlug` and `locations` only while the single-location
// function is on; the page does not read the flag itself.
const json = (body: unknown) => ({
  status: 200,
  contentType: "application/json",
  body: JSON.stringify(body),
});

const publicPage = (body: object) => ({
  name: "Iglesia Vida Nueva",
  type: "CHURCH",
  socialLinks: {},
  team: [],
  positions: [],
  ...body,
});

const servePage = (page: Page, slug: string, body: object) =>
  page.route(`**/v1/public/organizations/${slug}`, (route) =>
    route.fulfill(json(publicPage(body))),
  );

test.describe(
  "Portal › Página pública de la iglesia",
  { tag: "@story", annotation: { type: "issue", description: "#323" } },
  () => {
    test("el enlace de la única sede lleva a la página de la iglesia @captura", async ({
      page,
    }) => {
      await servePage(page, "sede", {
        name: "Sede Principal",
        type: "LOCATION",
        canonicalSlug: "iglesia",
      });
      await servePage(page, "iglesia", {
        address: "Av. Los Olivos 245",
        schedule: "Domingos 10 a. m.",
      });

      await page.goto("/g/sede");

      await expect(page).toHaveURL("/g/iglesia");
      await expect(
        page.getByText("Dirección: Av. Los Olivos 245"),
      ).toBeVisible();
      await expect(page.getByRole("heading", { name: "Sedes" })).toHaveCount(0);
    });

    test("con dos sedes la iglesia las lista y cada una abre su página @captura", async ({
      page,
    }) => {
      await servePage(page, "iglesia", {
        locations: [
          {
            name: "Sede Norte",
            slug: "norte",
            address: "Av. Norte 1",
            schedule: "Domingos 9 a. m.",
          },
          { name: "Sede Sur", slug: "sur", address: "Av. Sur 2" },
        ],
      });
      await servePage(page, "norte", {
        name: "Sede Norte",
        type: "LOCATION",
        address: "Av. Norte 1",
        schedule: "Domingos 9 a. m.",
      });

      await page.goto("/g/iglesia");

      const north = page.getByRole("link", { name: /Sede Norte/ });
      await expect(north).toHaveAttribute("href", "/g/norte");
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa"])
        .analyze();
      expect(
        violations.filter(({ impact }) =>
          ["serious", "critical"].includes(impact ?? ""),
        ),
      ).toEqual([]);
      await test
        .info()
        .attach("captura: la página de la iglesia lista sus dos sedes", {
          body: await page.screenshot(),
          contentType: "image/png",
        });

      await north.click();

      await expect(page).toHaveURL("/g/norte");
      await expect(
        page.getByRole("heading", { name: "Sede Norte", level: 1 }),
      ).toBeVisible();
    });

    // Only a browser lays text out, so a component test cannot see this.
    test("en un teléfono angosto, una sede con texto sin espacios se lee entera", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await servePage(page, "iglesia", {
        locations: [
          {
            name: "SedeCentroDeLaCiudadDeNuestraIglesia",
            slug: "centro",
            address: "https://maps.example.com/place/sede-centro-av-los-olivos",
          },
        ],
      });

      await page.goto("/g/iglesia");

      // The list hides what overflows it.
      const list = page.getByRole("list", { name: "Sedes" });
      await expect(list).toBeVisible();
      expect(await list.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(
        0,
      );
    });
  },
);
