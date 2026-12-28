"use client";
import type {} from "@mui/x-date-pickers/themeAugmentation";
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

// The radii of the design. `shape.borderRadius` stays MUI's: the screens that
// write `borderRadius: 2` in `sx` multiply it.
const radius = {
  control: 10,
  menu: 14,
  card: 16,
  dialog: 20,
  pill: 999,
} as const;

// A yellow ring alone does not show on white, so it goes with an ink one.
const focusRing = {
  outline: `3px solid ${palette.yellow}`,
  outlineOffset: 2,
  boxShadow: `0 0 0 2px ${palette.ink}`,
};

const wide = "@media (min-width:900px)";

const pageTitle = {
  fontSize: 27,
  lineHeight: 1.15,
  fontWeight: 600,
  letterSpacing: "-0.025em",
  [wide]: { fontSize: 32 },
};

const sectionTitle = {
  fontSize: 18,
  lineHeight: 1.3,
  fontWeight: 600,
  letterSpacing: "-0.01em",
};

const theme = createTheme({
  palette: {
    // `dark` is the hover of a filled button: the one MUI derives from a color
    // as black as ink cannot be told apart from it.
    primary: {
      main: palette.ink,
      dark: palette.inkSoft,
      contrastText: palette.paper,
    },
    secondary: {
      main: palette.yellow,
      dark: palette.yellowSoft,
      contrastText: palette.ink,
    },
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
    fontFamily: "var(--font-sans)",
    h1: pageTitle,
    h2: sectionTitle,
    h3: { fontWeight: 600, letterSpacing: "-0.025em" },
    // The pages title themselves with h4.
    h4: pageTitle,
    h5: { fontSize: 24, lineHeight: 1.25, fontWeight: 600 },
    h6: sectionTitle,
    button: { textTransform: "none", fontWeight: 600 },
  },
  components: {
    MuiButtonBase: {
      // A bare <button> does not take the page's font on its own.
      styleOverrides: {
        root: { fontFamily: "inherit", "&.Mui-focusVisible": focusRing },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          // `disableElevation` takes the shadow off a focused button.
          "&.Mui-focusVisible": focusRing,
          minHeight: 44,
          borderRadius: radius.control,
          paddingInline: 18,
          variants: [
            {
              props: { variant: "outlined", color: "primary" },
              style: { borderColor: palette.lineStrong },
            },
            {
              props: { variant: "outlined", color: "inherit" },
              style: { borderColor: palette.lineStrong },
            },
          ],
        },
      },
    },
    MuiIconButton: {
      styleOverrides: { sizeMedium: { padding: 10 } },
    },
    MuiToggleButton: {
      styleOverrides: { root: { minHeight: 44, textTransform: "none" } },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: "none",
          fontWeight: 600,
          fontSize: 15,
          minHeight: 48,
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: radius.pill, fontWeight: 500 },
      },
    },
    MuiCard: {
      defaultProps: { variant: "outlined" },
      styleOverrides: { root: { borderRadius: radius.card } },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          variants: [
            {
              props: { variant: "outlined" },
              style: { borderRadius: radius.card },
            },
          ],
        },
      },
    },
    MuiAlert: {
      styleOverrides: { root: { borderRadius: radius.control + 2 } },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: radius.dialog,
          variants: [
            { props: { fullScreen: true }, style: { borderRadius: 0 } },
          ],
        },
      },
    },
    MuiDialogTitle: {
      styleOverrides: { root: sectionTitle },
    },
    MuiDialogActions: {
      styleOverrides: { root: { padding: "12px 24px 20px" } },
    },
    MuiPopover: {
      styleOverrides: {
        paper: {
          borderRadius: radius.menu,
          border: `1px solid ${palette.line}`,
        },
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: {
          minHeight: 44,
          marginInline: 6,
          borderRadius: radius.control,
        },
      },
    },
    MuiAutocomplete: {
      styleOverrides: {
        paper: { borderRadius: radius.menu },
        option: { minHeight: 44 },
      },
    },
    // The mark of a required field (see RequiredFieldsNote).
    MuiFormLabel: {
      styleOverrides: { asterisk: { color: palette.danger } },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: radius.control,
          "& .MuiOutlinedInput-notchedOutline": {
            borderColor: palette.lineStrong,
          },
        },
      },
    },
    MuiPickersOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: radius.control,
          "& .MuiPickersOutlinedInput-notchedOutline": {
            borderColor: palette.lineStrong,
          },
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          backgroundColor: palette.mist,
          color: palette.inkSoft,
          fontSize: 13,
          fontWeight: 500,
        },
      },
    },
    // Above the phone's bottom bar, when the frame shows one.
    MuiSnackbar: {
      styleOverrides: {
        root: { "&&": { bottom: "calc(var(--bottom-bar, 0px) + 16px)" } },
      },
    },
    MuiSnackbarContent: {
      styleOverrides: {
        root: {
          borderRadius: radius.control + 2,
          backgroundColor: palette.night,
        },
      },
    },
  },
});

export default theme;
