import { readFileSync } from "node:fs";
import { expect, type Locator, type Page } from "@playwright/test";
import { palette } from "../app/src/palette";

// The browser reports a computed color as `rgb(r, g, b)`.
const asCss = (hex: string) =>
  `rgb(${[1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16)).join(", ")})`;

export const json = (body: unknown) => ({
  status: 200,
  contentType: "application/json",
  body: JSON.stringify(body),
});

/**
 * Steps shared by the "Exportar a Excel" stories: the tooltip says what the
 * icon does, the download carries the expected name and is a real .xlsx, and
 * the icon is ready again (the final capture).
 */
export async function exportToExcel(
  page: Page,
  button: Locator,
  fileName: RegExp,
  capture: (name: string) => Promise<void>,
) {
  await button.hover();
  await expect(page.getByRole("tooltip")).toHaveText("Exportar a Excel");
  // Fully faded in, so the capture shows it.
  await expect(page.locator(".MuiTooltip-tooltip")).toHaveCSS("opacity", "1");
  await capture("captura: el tooltip al pasar el mouse, antes de descargar");

  const downloading = page.waitForEvent("download");
  await button.click();
  const download = await downloading;

  expect(download.suggestedFilename()).toMatch(fileName);
  // An .xlsx is a zip file: it starts with "PK".
  const file = readFileSync(await download.path());
  expect(file.subarray(0, 2).toString()).toBe("PK");
  // While busy MUI fades the icon to transparent: wait for its color
  // (primary) to return.
  await expect(button).toBeEnabled();
  await expect(button).toHaveCSS("color", asCss(palette.ink));
}
