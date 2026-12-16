import { readFileSync } from "node:fs";
import { test, expect } from "./fixtures";
import { NODE_ID } from "./e2e-env";

const json = (body: unknown) => ({
  status: 200,
  contentType: "application/json",
  body: JSON.stringify(body),
});

const eventId = "55555555-5555-5555-5555-555555555555";

test.describe(
  "Eventos › Exportar la asistencia a Excel",
  { tag: "@story", annotation: { type: "issue", description: "#244" } },
  () => {
    test("descarga la asistencia del evento con su nombre y la fecha @captura", async ({
      page,
    }) => {
      await page.route(`**/v1/events/${eventId}`, (route) =>
        route.fulfill(
          json({
            id: eventId,
            title: "Culto dominical",
            start: "2030-01-06T15:00:00Z",
            end: "2030-01-06T17:00:00Z",
            isACourse: false,
            speakers: [],
          }),
        ),
      );
      await page.route(`**/v1/events/${eventId}/registration`, (route) =>
        route.fulfill(json({ enabled: false, tickets: [] })),
      );
      await page.route(`**/v1/events/${eventId}/registrations`, (route) =>
        route.fulfill(json([])),
      );
      await page.route(`**/v1/events/${eventId}/attendance`, (route) =>
        route.fulfill(
          json({
            personIds: ["p1"],
            guestCount: 2,
            marks: [
              {
                personId: "p1",
                source: "MANUAL",
                markedAt: "2030-01-06T15:10:00Z",
              },
            ],
          }),
        ),
      );
      await page.route(`**/v1/events/${eventId}/attendance/summary`, (route) =>
        route.fulfill(json({ people: 1, ticketOnly: 0, guests: 2, total: 3 })),
      );
      await page.route("**/v1/people?*", (route) =>
        route.fulfill(
          json({
            content: [
              { id: "p1", fullName: "Ana Díaz" },
              { id: "p2", fullName: "Beto Ruiz" },
            ],
            totalElements: 2,
            totalPages: 1,
          }),
        ),
      );

      await page.goto(`/portal/${NODE_ID}/event/${eventId}/attendance`);
      await page.getByRole("tab", { name: /Asistencia/ }).click();
      const list = page.getByRole("region", { name: "Lista de asistencia" });
      await expect(list.getByText("Beto Ruiz")).toBeVisible();
      const button = list.getByRole("button", { name: "Exportar a Excel" });
      // Steps of the flow for the PR's captures (scripts/evidence.mts).
      await list.scrollIntoViewIfNeeded();
      await test
        .info()
        .attach("captura: el ícono de descarga en la lista de asistencia", {
          body: await page.screenshot(),
          contentType: "image/png",
        });
      await button.hover();
      await expect(page.getByRole("tooltip")).toHaveText("Exportar a Excel");
      await expect(page.locator(".MuiTooltip-tooltip")).toHaveCSS(
        "opacity",
        "1",
      );
      await test
        .info()
        .attach("captura: el tooltip al pasar el mouse, antes de descargar", {
          body: await page.screenshot(),
          contentType: "image/png",
        });

      const downloading = page.waitForEvent("download");
      await button.click();
      const download = await downloading;

      expect(download.suggestedFilename()).toMatch(
        /^asistencia-culto-dominical-\d{4}-\d{2}-\d{2}\.xlsx$/,
      );
      // An .xlsx is a zip: it starts with "PK".
      const file = readFileSync(await download.path());
      expect(file.subarray(0, 2).toString()).toBe("PK");
      // The final capture shows the icon again, not the fading spinner.
      await expect(button).toBeEnabled();
      await expect(button).toHaveCSS("color", "rgb(25, 118, 210)");
    });
  },
);
