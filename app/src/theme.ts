"use client";
import { createTheme } from "@mui/material/styles";
import { palette } from "./palette";

type NightColors = Readonly<{
  main: string;
  raised: string;
  line: string;
  soft: string;
}>;

type AccentColors = Readonly<{ soft: string; text: string }>;

// One per category, always used in this order.
type CategoryColors = readonly [string, string, string, string, string, string];

// Besides the colors of the brand that MUI's palette has no slot for, the state
// colors gain `soft`, the background of their notices.
declare module "@mui/material/styles" {
  interface Palette {
    mist: string;
    lineStrong: string;
    night: NightColors;
    yellow: AccentColors;
    category: CategoryColors;
  }
  interface PaletteOptions {
    mist?: string;
    lineStrong?: string;
    night?: NightColors;
    yellow?: AccentColors;
    category?: CategoryColors;
  }
  interface PaletteColor {
    soft?: string;
  }
  interface SimplePaletteColorOptions {
    soft?: string;
  }
}

const state = (main: string, soft: string) => ({
  main,
  soft,
  contrastText: palette.paper,
});

const theme = createTheme({
  palette: {
    // `dark` is the hover of a filled button: the one MUI derives from a color
    // as black as ink cannot be told apart from it.
    primary: {
      main: palette.ink,
      dark: palette.inkSoft,
      contrastText: palette.paper,
    },
    secondary: { main: palette.yellow, contrastText: palette.ink },
    error: state(palette.danger, palette.dangerSoft),
    warning: state(palette.warning, palette.warningSoft),
    success: state(palette.success, palette.successSoft),
    info: state(palette.info, palette.infoSoft),
    background: { default: palette.paper, paper: palette.surface },
    text: { primary: palette.ink, secondary: palette.inkSoft },
    divider: palette.line,
    mist: palette.mist,
    lineStrong: palette.lineStrong,
    night: {
      main: palette.night,
      raised: palette.nightRaised,
      line: palette.nightLine,
      soft: palette.nightSoft,
    },
    yellow: { soft: palette.yellowSoft, text: palette.yellowText },
    category: [
      palette.catTeal,
      palette.catIndigo,
      palette.catPlum,
      palette.catRust,
      palette.catSlate,
      palette.catBronze,
    ],
  },
  typography: {
    fontFamily: "var(--font-roboto)",
  },
});

export default theme;
