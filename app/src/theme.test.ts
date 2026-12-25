import { describe, expect, it } from "vitest";
import { palette } from "./palette";
import theme from "./theme";

describe("the portal theme", () => {
  it("takes the MUI colors from the palette", () => {
    expect(theme.palette).toMatchObject({
      primary: {
        main: palette.ink,
        dark: palette.inkSoft,
        contrastText: palette.paper,
      },
      secondary: { main: palette.yellow, contrastText: palette.ink },
      error: { main: palette.danger, contrastText: palette.paper },
      warning: { main: palette.warning, contrastText: palette.paper },
      success: { main: palette.success, contrastText: palette.paper },
      info: { main: palette.info, contrastText: palette.paper },
      background: { default: palette.paper, paper: palette.surface },
      text: { primary: palette.ink, secondary: palette.inkSoft },
      divider: palette.line,
    });
  });

  it("offers the colors MUI has no slot for", () => {
    const { palette: colors } = theme;

    expect(colors.mist).toBe(palette.mist);
    expect(colors.lineStrong).toBe(palette.lineStrong);
    expect(colors.night).toEqual({
      main: palette.night,
      raised: palette.nightRaised,
      line: palette.nightLine,
      soft: palette.nightSoft,
    });
    expect(colors.yellow).toEqual({
      soft: palette.yellowSoft,
      text: palette.yellowText,
    });
    expect([
      colors.error.soft,
      colors.warning.soft,
      colors.success.soft,
      colors.info.soft,
    ]).toEqual([
      palette.dangerSoft,
      palette.warningSoft,
      palette.successSoft,
      palette.infoSoft,
    ]);
    expect(colors.category).toEqual([
      palette.catTeal,
      palette.catIndigo,
      palette.catPlum,
      palette.catRust,
      palette.catSlate,
      palette.catBronze,
    ]);
  });
});
