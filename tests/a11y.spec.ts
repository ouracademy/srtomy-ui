import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { CHAT_URL, eventsThisWeek, fulfillChat } from "./chatStream";
import { test, expect } from "./fixtures";

const story = {
  tag: "@story",
  annotation: { type: "issue", description: "#184" },
};

const nodeId = "11111111-1111-1111-1111-111111111111";

const json = (body: unknown) => ({
  status: 200,
  contentType: "application/json",
  body: JSON.stringify(body),
});

const seriousViolations = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();

  return violations
    .filter((v) => ["serious", "critical"].includes(v.impact ?? ""))
    .map(
      (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`,
    );
};

test.describe("Portal › Accesibilidad", story, () => {
  test.beforeEach(async ({ page }) => {
    await page.route("**/organizations/*/positions**", (route) =>
      route.fulfill(json([])),
    );
    await page.route(`**/organizations/${nodeId}`, (route) =>
      route.fulfill(
        json({ id: nodeId, name: "Sede Central", type: "LOCATION" }),
      ),
    );
    await page.route("**/organizations/*/childs**", (route) =>
      route.fulfill(json([])),
    );
    await page.route("**/people**", (route) =>
      route.fulfill(json({ content: [] })),
    );
  });

  const pages = [
    { name: "Landing", path: "/" },
    { name: "Crear grupo", path: `/portal/${nodeId}/location/groups/create` },
    { name: "Registrar persona", path: `/portal/${nodeId}/person/create` },
    { name: "Cargos", path: `/portal/${nodeId}/positions` },
    { name: "Mi espacio", path: "/portal/me" },
  ];

  for (const { name, path } of pages) {
    test(`${name} no tiene violaciones graves`, async ({ page }) => {
      await page.goto(path);
      await page.getByRole("main").waitFor();

      expect(await seriousViolations(page)).toEqual([]);
    });
  }

  test("Lista de personas no tiene violaciones graves", async ({ page }) => {
    await page.route("**/people?*", (route) =>
      route.fulfill(
        json({
          content: [
            {
              id: "p1",
              fullName: "Ana Diaz",
              email: "ana@mail.com",
              memberState: "MEMBER",
            },
            { id: "p2", fullName: "Beto Ruiz", memberState: "VISITOR" },
            // The signed-in user of tests/fixtures.ts: shows the header color.
            { id: "p4", fullName: "E2E User", memberState: "MEMBER" },
            {
              id: "p3",
              fullName: "Carla Paz",
              memberState: "MEMBERSHIP_IN_PROGRESS",
            },
          ],
          totalElements: 40,
        }),
      ),
    );
    await page.goto(`/portal/${nodeId}/person`);
    await expect(page.getByText("Beto Ruiz")).toBeVisible();

    expect(await seriousViolations(page)).toEqual([]);
  });

  test("Lista de grupos y ministerios no tiene violaciones graves", async ({
    page,
  }) => {
    await page.route(`**/organizations/${nodeId}/childs**`, (route) =>
      route.fulfill(
        json([
          {
            id: "g1",
            name: "Jóvenes",
            type: "GROUP",
            schedule: "Sábados 5 pm",
          },
          { id: "g2", name: "Alabanza", type: "MINISTRY" },
        ]),
      ),
    );
    await page.goto(`/portal/${nodeId}/groups`);
    await expect(page.getByText("Alabanza")).toBeVisible();

    expect(await seriousViolations(page)).toEqual([]);
  });

  test("El panel del asistente no tiene violaciones graves", async ({
    page,
  }) => {
    await page.route(CHAT_URL, (route) => fulfillChat(route, eventsThisWeek));
    await page.goto(`/portal/${nodeId}/location`);
    await page.getByRole("button", { name: "Abrir asistente" }).click();
    const panel = page.getByRole("dialog", { name: "Asistente" });

    // Empty, with its suggestions, and then with an answer.
    for (const step of ["vacío", "con respuesta"]) {
      if (step === "con respuesta") {
        const field = panel.getByRole("textbox", {
          name: "Escribe tu pregunta",
        });
        await field.fill("¿Qué eventos hay esta semana?");
        await field.press("Enter");
        await expect(
          panel.getByRole("list", { name: "Conversación" }),
        ).toContainText("Ensayo de alabanza");
      } else {
        await expect(
          panel.getByRole("list", { name: "Sugerencias" }),
        ).toBeVisible();
      }

      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa"])
        .analyze();
      const serious = violations.filter((v) =>
        ["serious", "critical"].includes(v.impact ?? ""),
      );
      expect(
        serious.map(
          (v) =>
            `${step} ${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`,
        ),
      ).toEqual([]);
    }
  });

  test("Página pública, invitación y directorio no tienen violaciones graves", async ({
    page,
  }) => {
    await page.route("**/v1/public/organizations/abc", (route) =>
      route.fulfill(
        json({
          name: "Iglesia E2E",
          type: "CHURCH",
          schedule: "Domingos 10 am",
          socialLinks: { website: "https://iglesia.example" },
          team: ["Ana Díaz"],
          positions: [{ position: "Pastor", people: ["Pedro Pastor"] }],
          orgChart: {
            name: "Iglesia E2E",
            type: "CHURCH",
            slug: "abc",
            team: [],
            children: [
              { name: "Sede Norte", slug: "norte", team: [], children: [] },
            ],
          },
        }),
      ),
    );
    await page.route("**/v1/public/invitations/tok", (route) =>
      route.fulfill(
        json({
          email: "ana@example.com",
          organizationName: "Sede Central",
          positionName: "Ujier",
          status: "PENDING",
        }),
      ),
    );
    await page.route("**/v1/organizations/*/directory", (route) =>
      route.fulfill(
        json([
          {
            id: nodeId,
            name: "Sede Central",
            type: "LOCATION",
            schedule: "Domingos",
            team: ["Ana Díaz"],
            memberVisibility: "CHURCH",
          },
        ]),
      ),
    );

    await page.route("**/v1/public/events/curso", (route) =>
      route.fulfill(
        json({
          title: "Curso de discipulado",
          start: "2030-01-05T15:00:00Z",
          end: "2030-01-05T17:00:00Z",
          isACourse: true,
          organizationName: "Jóvenes",
          canRegister: true,
          // The pages of an event that is part of another and of one with a
          // program are checked too.
          container: { slug: "congreso", title: "Congreso" },
          program: [
            {
              slug: "taller",
              title: "Taller de liderazgo",
              start: "2030-01-05T15:00:00Z",
              end: "2030-01-05T16:00:00Z",
              isACourse: false,
              registrationMode: "INHERIT",
              includedInTicket: true,
            },
            {
              slug: "escuela",
              title: "Escuela bíblica",
              start: "2030-01-06T15:00:00Z",
              end: "2030-01-06T16:00:00Z",
              isACourse: true,
              registrationMode: "OPEN",
              includedInTicket: false,
            },
          ],
          registration: {
            open: true,
            requiresAccount: false,
            soldOut: false,
            tickets: [
              {
                id: "t1",
                name: "General",
                priceCents: 0,
                currency: "PEN",
                onSale: true,
                remaining: 12,
              },
              {
                id: "t2",
                name: "VIP",
                priceCents: 2500,
                currency: "PEN",
                onSale: true,
                remaining: 0,
              },
            ],
          },
        }),
      ),
    );
    await page.route("**/v1/public/attendance/tok", (route) =>
      route.fulfill(
        json({
          title: "Culto dominical",
          start: "2030-01-05T15:00:00Z",
          organizationName: "Iglesia E2E",
          status: "OPEN",
        }),
      ),
    );

    for (const path of [
      "/g/abc",
      "/e/curso",
      "/a/tok",
      "/e/curso/cancelar/codigo",
      "/invitacion/tok",
      `/portal/${nodeId}/directory`,
    ]) {
      await page.goto(path);
      await page
        .getByRole("main")
        .or(page.getByRole("list").first())
        .first()
        .waitFor();

      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa"])
        .analyze();

      const serious = violations.filter((v) =>
        ["serious", "critical"].includes(v.impact ?? ""),
      );
      expect(
        serious.map(
          (v) =>
            `${path} ${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`,
        ),
      ).toEqual([]);
    }
  });
});
