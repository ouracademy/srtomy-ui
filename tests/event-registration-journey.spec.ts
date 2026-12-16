import type { Page, Route } from "@playwright/test";
import { test, expect } from "./fixtures";
import { firstCalendarSlot } from "./calendar";
import { NODE_ID } from "./e2e-env";

const eventId = "66666666-6666-6666-6666-666666666666";
const slug = "culto-de-jovenes";

const json = (body: unknown, status = 200) => ({
  status,
  contentType: "application/json",
  body: JSON.stringify(body),
});

type Ticket = {
  id: string;
  name: string;
  priceCents: number;
  quantity?: number;
  sold: number;
};

type Registration = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  ticketName: string;
  status: "CONFIRMED";
  checkedInAt?: string;
};

/**
 * srtomy-api as a fake in memory: each request reads and changes the same event, so what one
 * screen sends is what the next one reads (the `testing` skill prefers a fake to chained stubs).
 * It keeps the body of each request the journey checks.
 */
async function fakeApi(page: Page) {
  const state = {
    event: undefined as Record<string, unknown> | undefined,
    tickets: [] as Ticket[],
    registrations: [] as Registration[],
  };
  const sent: Record<string, unknown> = {};
  const enabled = () => state.tickets.length > 0;
  const setup = () => ({
    enabled: enabled(),
    open: enabled(),
    requiresAccount: false,
    confirmed: state.registrations.length,
    checkedIn: state.registrations.filter((item) => item.checkedInAt).length,
    tickets: state.tickets,
  });

  const handle = async (route: Route) => {
    const request = route.request();
    const method = request.method();
    const path = new URL(request.url()).pathname;
    const event = `/v1/events/${eventId}`;

    // The calendar's list: the journey leaves it as soon as the event is saved.
    if (method === "GET" && path === "/v1/events")
      return route.fulfill(json([]));
    if (method === "POST" && path === "/v1/events") {
      const body = request.postDataJSON() as Record<string, string>;
      sent.event = body;
      state.event = {
        id: eventId,
        title: body.name,
        start: body.startTime,
        end: body.endTime,
        isACourse: false,
        speakers: [],
      };
      return route.fulfill(json(eventId, 201));
    }
    if (method === "GET" && path === event)
      return route.fulfill(json(state.event));
    if (path === `${event}/registration`) {
      if (method === "PUT") {
        const body = request.postDataJSON() as { tickets: Ticket[] };
        sent.registration = body;
        state.tickets = body.tickets.map((ticket, index) => ({
          ...ticket,
          id: `t${index + 1}`,
          sold: 0,
        }));
      }
      return route.fulfill(json(setup()));
    }
    if (path === `${event}/registrations`)
      return route.fulfill(json(state.registrations));
    const checkIn = path.match(
      new RegExp(`^${event}/registrations/([^/]+)/check-in$`),
    );
    if (method === "PUT" && checkIn) {
      sent.checkIn = request.postDataJSON();
      const person = state.registrations.find((item) => item.id === checkIn[1]);
      if (!person) return route.fulfill(json({ title: "Not Found" }, 404));
      person.checkedInAt = new Date().toISOString();
      return route.fulfill(
        json({
          registrationId: person.id,
          name: `${person.firstName} ${person.lastName}`,
          ticketName: person.ticketName,
        }),
      );
    }
    if (path === `${event}/sharing`)
      return route.fulfill(
        json({
          generalAccess: "ANYONE_WITH_LINK",
          slug,
          isACourse: false,
          shares: [],
          registrations: state.registrations.length,
        }),
      );
    if (path === `${event}/attendance`)
      return route.fulfill(json({ personIds: [], guestCount: 0, marks: [] }));
    if (path === `${event}/attendance/summary`)
      return route.fulfill(
        json({ people: 0, ticketOnly: 0, guests: 0, total: 0 }),
      );
    if (path === `${event}/notices`) return route.fulfill(json([]));
    if (path === `/v1/organizations/${NODE_ID}`)
      return route.fulfill(json({ id: NODE_ID, address: "Calle Principal 1" }));
    if (path.startsWith("/v1/people"))
      return route.fulfill(json({ content: [] }));

    if (method === "GET" && path === `/v1/public/events/${slug}`)
      return route.fulfill(
        json({
          title: state.event?.title,
          start: state.event?.start,
          end: state.event?.end,
          isACourse: false,
          organizationName: "Sede Central",
          canRegister: true,
          registration: {
            open: enabled(),
            requiresAccount: false,
            soldOut: false,
            tickets: state.tickets.map((ticket) => ({
              id: ticket.id,
              name: ticket.name,
              priceCents: ticket.priceCents,
              currency: "PEN",
              onSale: true,
              remaining: (ticket.quantity ?? 0) - ticket.sold,
            })),
          },
        }),
      );
    if (
      method === "POST" &&
      path === `/v1/public/events/${slug}/registrations`
    ) {
      const body = request.postDataJSON() as {
        ticketTypeId: string;
        firstName: string;
        lastName: string;
        email: string;
      };
      sent.publicRegistration = body;
      const ticket = state.tickets.find(
        (item) => item.id === body.ticketTypeId,
      );
      if (!ticket) return route.fulfill(json({ title: "Bad Request" }, 400));
      ticket.sold += 1;
      state.registrations.push({
        id: `r${state.registrations.length + 1}`,
        firstName: body.firstName,
        lastName: body.lastName,
        email: body.email,
        ticketName: ticket.name,
        status: "CONFIRMED",
      });
      return route.fulfill(
        json(
          {
            alreadyRegistered: false,
            status: "CONFIRMED",
            cancelCode: "codigo-cancelar",
            ticketCode: "codigo-ticket",
          },
          201,
        ),
      );
    }
    // Who the user is and what they may do: tests/fixtures.ts.
    return route.fallback();
  };

  await page.route(
    (url) =>
      url.pathname.startsWith("/v1/events") ||
      url.pathname.startsWith("/v1/public/") ||
      url.pathname.startsWith("/v1/people") ||
      url.pathname === `/v1/organizations/${NODE_ID}`,
    handle,
  );
  return sent;
}

test(
  "la iglesia crea un evento, alguien se inscribe y se marca su ingreso",
  { tag: "@journey", annotation: { type: "issue", description: "#253" } },
  async ({ page }) => {
    // Four screens, and the first visit to each compiles its page in the dev
    // server, which takes longer than the default 30 s of a test.
    test.setTimeout(120_000);
    const sent = await fakeApi(page);

    // 1. The organizer creates the event from the calendar of the location.
    await page.goto(`/portal/${NODE_ID}/event`);
    await expect(
      page.getByRole("heading", { name: /eventos y cursos/i }),
    ).toBeVisible();
    await firstCalendarSlot(page).click({ force: true });
    const form = page.getByRole("dialog");
    await form.getByRole("checkbox", { name: "Evento", exact: true }).check();
    await form.getByPlaceholder(/Agregar título/i).fill("Culto de jóvenes");
    await form.getByRole("button", { name: /Guardar/i }).click();

    await expect(page).toHaveURL(
      new RegExp(`/portal/${NODE_ID}/event/${eventId}/attendance$`),
      { timeout: 30_000 },
    );
    expect(sent.event).toMatchObject({
      name: "Culto de jóvenes",
      organizationId: NODE_ID,
      isACourse: false,
    });

    // 2. On the event's screen, the event starts asking for registration.
    await page.getByRole("button", { name: "Activar inscripción" }).click();
    const setup = page.getByRole("dialog", {
      name: "Inscripción de «Culto de jóvenes»",
    });
    await setup.getByRole("switch", { name: "Pedir inscripción" }).click();
    await setup.getByLabel("Cupos").fill("30");
    await setup.getByRole("button", { name: "Guardar" }).click();
    await expect(page.getByText("Inscripción guardada")).toBeVisible();
    expect(sent.registration).toMatchObject({
      requiresAccount: false,
      tickets: [{ name: "General", priceCents: 0, quantity: 30 }],
    });

    // The link people sign up with is the one «Compartir» gives.
    await page.getByRole("button", { name: "Compartir", exact: true }).click();
    const link = await page
      .getByRole("dialog", { name: "Compartir «Culto de jóvenes»" })
      .getByRole("textbox", { name: "Enlace" })
      .inputValue();
    expect(link).toMatch(new RegExp(`/e/${slug}$`));

    // 3. Someone opens that link and registers, with no account.
    await page.goto(link);
    await expect(
      page.getByRole("heading", { name: "Culto de jóvenes", level: 1 }),
    ).toBeVisible({ timeout: 30_000 });
    await page.getByLabel(/Nombre/).fill("Rosa");
    await page.getByLabel(/Apellido/).fill("Díaz");
    await page.getByLabel(/Correo/).fill("rosa@example.com");
    await page.getByRole("button", { name: "Inscribirme" }).click();
    await expect(
      page.getByText("Listo, quedó inscrito. Gracias."),
    ).toBeVisible();
    expect(sent.publicRegistration).toEqual({
      ticketTypeId: "t1",
      firstName: "Rosa",
      lastName: "Díaz",
      email: "rosa@example.com",
    });

    // 4. At the door, the usher marks that she came in, on the attendance
    // screen.
    await page.goto(`/portal/${NODE_ID}/event/${eventId}/attendance`);
    const registered = page
      .getByRole("region", { name: "Inscritos" })
      .getByRole("listitem")
      .filter({ hasText: "Rosa Díaz" });
    await expect(registered).toContainText("Aún no", { timeout: 30_000 });
    await page
      .getByRole("button", { name: "Marcar el ingreso de Rosa Díaz" })
      .click();

    await expect(page.getByText("Ingreso marcado")).toBeVisible();
    expect(sent.checkIn).toEqual({ checkedIn: true });
    await expect(registered).toContainText("Ingresó a las");
  },
);
