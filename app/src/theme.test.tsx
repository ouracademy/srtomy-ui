import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { renderWithTheme } from "@/app/(components)/renderWithTheme.test-utils";
import { palette, type ColorName } from "./palette";

afterEach(cleanup);

// What a screen writes in `sx`, and the color of the brand it must get.
const TOKENS: (readonly [string, ColorName])[] = [
  ["primary.main", "ink"],
  ["primary.dark", "inkSoft"],
  ["secondary.main", "yellow"],
  ["error.main", "danger"],
  ["error.soft", "dangerSoft"],
  ["warning.main", "warning"],
  ["warning.soft", "warningSoft"],
  ["success.main", "success"],
  ["success.soft", "successSoft"],
  ["info.main", "info"],
  ["info.soft", "infoSoft"],
  ["background.default", "paper"],
  ["background.paper", "surface"],
  ["text.primary", "ink"],
  ["text.secondary", "inkSoft"],
  ["divider", "line"],
  ["mist", "mist"],
  ["lineStrong", "lineStrong"],
  ["night.main", "night"],
  ["night.raised", "nightRaised"],
  ["night.line", "nightLine"],
  ["night.soft", "nightSoft"],
  ["yellow.soft", "yellowSoft"],
  ["yellow.text", "yellowText"],
  ["category.0", "catTeal"],
  ["category.1", "catIndigo"],
  ["category.2", "catPlum"],
  ["category.3", "catRust"],
  ["category.4", "catSlate"],
  ["category.5", "catBronze"],
];

describe("the portal theme", () => {
  it.each(TOKENS)("paints %s with %s", (token, color) => {
    renderWithTheme(<Box sx={{ bgcolor: token }}>muestra</Box>);

    expect(screen.getByText("muestra")).toHaveStyle({
      backgroundColor: palette[color],
    });
  });

  it.each([
    ["primary", "ink", "paper"],
    ["secondary", "yellow", "ink"],
    ["error", "danger", "paper"],
    ["warning", "warning", "paper"],
    ["success", "success", "paper"],
    ["info", "info", "paper"],
  ] as const)("fills a %s button with %s and %s text", (color, fill, text) => {
    renderWithTheme(
      <Button variant="contained" color={color}>
        muestra
      </Button>,
    );

    expect(screen.getByRole("button")).toHaveStyle({
      backgroundColor: palette[fill],
      color: palette[text],
    });
  });
});
