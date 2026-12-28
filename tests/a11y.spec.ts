import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { firstCalendarSlot } from "./calendar";
import { CHAT_URL, eventsThisWeek, fulfillChat } from "./chatStream";
import { USER_NAME } from "./e2e-env";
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
            { id: "p4", fullName: USER_NAME, memberState: "MEMBER" },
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

const eventsStory = {
  tag: "@story",
  annotation: { type: "issue", description: "#252" },
};

// axe reads the colours as painted: a button that has just been enabled is
// still fading from grey, so the event screens are checked with no transitions.
const stopTransitions = (page: Page) =>
  page.addStyleTag({
    content:
      "*, *::before, *::after { transition: none !important; animation: none !important; }",
  });

test.describe("Eventos › Accesibilidad", eventsStory, () => {
  const eventId = "77777777-7777-7777-7777-777777777777";
  // Today, so the event shows in the week the calendar opens on.
  const today = new Date().toISOString().slice(0, 10);
  const event = {
    id: eventId,
    title: "Curso de discipulado",
    start: `${today}T15:00:00Z`,
    end: `${today}T17:00:00Z`,
    isACourse: true,
    speakers: [],
  };

  test.beforeEach(async ({ page }) => {
    await page.route(`**/organizations/${nodeId}`, (route) =>
      route.fulfill(
        json({ id: nodeId, name: "Sede Central", type: "LOCATION" }),
      ),
    );
  });

  test("la lista de eventos no tiene violaciones graves", async ({ page }) => {
    await page.route("**/v1/events?*", (route) => route.fulfill(json([event])));
    await page.goto(`/portal/${nodeId}/event`);
    await stopTransitions(page);
    await expect(page.getByText("Curso de discipulado").first()).toBeVisible();
    const list = await seriousViolations(page);

    // The dialog to add an event, with its «Evento» or «Curso» choice.
    await firstCalendarSlot(page).click({ force: true });
    const dialog = page.getByRole("dialog");
    await expect(
      dialog.getByRole("checkbox", { name: "Curso", exact: true }),
    ).toBeVisible();
    const creation = await seriousViolations(page);

    expect({ list, creation }).toEqual({ list: [], creation: [] });
  });

  test("la pantalla de un evento con inscritos y asistencia no tiene violaciones graves en Detalle ni en Asistencia", async ({
    page,
  }) => {
    await page.route(`**/v1/events/${eventId}`, (route) =>
      route.fulfill(json(event)),
    );
    await page.route(`**/v1/events/${eventId}/registration`, (route) =>
      route.fulfill(
        json({
          enabled: true,
          open: true,
          requiresAccount: false,
          confirmed: 2,
          checkedIn: 1,
          tickets: [
            { id: "t1", name: "General", priceCents: 0, quantity: 30, sold: 2 },
          ],
        }),
      ),
    );
    await page.route(`**/v1/events/${eventId}/registrations`, (route) =>
      route.fulfill(
        json([
          {
            id: "r1",
            firstName: "Lucía",
            lastName: "Mora",
            email: "lucia@example.com",
            ticketName: "General",
            status: "CONFIRMED",
            checkedInAt: `${today}T15:10:00Z`,
          },
          {
            id: "r2",
            firstName: "Ana",
            lastName: "Paz",
            email: "ana@example.com",
            ticketName: "General",
            status: "CONFIRMED",
          },
        ]),
      ),
    );
    await page.route(`**/v1/events/${eventId}/attendance`, (route) =>
      route.fulfill(
        json({
          personIds: ["p1"],
          guestCount: 3,
          marks: [
            {
              personId: "p1",
              source: "MANUAL",
              markedAt: `${today}T15:05:00Z`,
            },
          ],
        }),
      ),
    );
    await page.route(`**/v1/events/${eventId}/attendance/summary`, (route) =>
      route.fulfill(json({ people: 1, ticketOnly: 1, guests: 3, total: 5 })),
    );
    await page.route(`**/v1/events/${eventId}/attendance/qr`, (route) =>
      route.fulfill(
        json({
          token: "abc.1.def",
          refreshAt: new Date(Date.now() + 300_000).toISOString(),
        }),
      ),
    );
    await page.route(`**/v1/events/${eventId}/notices`, (route) =>
      route.fulfill(json([])),
    );
    await page.route(`**/v1/events/${eventId}/sharing`, (route) =>
      route.fulfill(
        json({
          generalAccess: "RESTRICTED",
          slug: "curso",
          isACourse: true,
          shares: [],
          registrations: 2,
        }),
      ),
    );
    await page.route("**/people?*", (route) =>
      route.fulfill(
        json({
          content: [
            { id: "p1", fullName: "Rosa Quispe", memberState: "MEMBER" },
            { id: "p2", fullName: "Beto Ruiz", memberState: "VISITOR" },
          ],
          totalElements: 2,
        }),
      ),
    );

    await page.goto(`/portal/${nodeId}/event/${eventId}/attendance`);
    await stopTransitions(page);
    await expect(
      page.getByRole("tab", { name: "Detalle", selected: true }),
    ).toBeVisible();
    await expect(page.getByText("Lucía Mora").first()).toBeVisible();
    const detail = await seriousViolations(page);

    await page.getByRole("tab", { name: /Asistencia/ }).click();
    await expect(page.getByText("Rosa Quispe")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Pantalla completa" }),
    ).toBeEnabled();
    const attendance = await seriousViolations(page);

    expect({ detail, attendance }).toEqual({ detail: [], attendance: [] });
  });
});
