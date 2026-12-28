import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { palette, type ColorName } from "@/app/src/palette";
import { renderWithTheme } from "./renderWithTheme.test-utils";
import { StatusTag, type StatusTone } from "./StatusTag";

afterEach(cleanup);

describe("StatusTag", () => {
  it.each<[StatusTone, ColorName, ColorName]>([
    ["neutral", "mist", "ink"],
    ["success", "successSoft", "success"],
    ["info", "infoSoft", "info"],
    ["warning", "warningSoft", "warning"],
    ["error", "dangerSoft", "danger"],
    ["brand", "yellowSoft", "yellowText"],
  ])("paints a %s tag with its soft fill and text", (tone, fill, text) => {
    renderWithTheme(<StatusTag tone={tone}>Confirmado</StatusTag>);

    expect(screen.getByText("Confirmado").parentElement).toHaveStyle({
      backgroundColor: palette[fill],
      color: palette[text],
    });
  });
});
