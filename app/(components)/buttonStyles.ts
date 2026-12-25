import type { SxProps, Theme } from "@mui/material/styles";

// A button filled with a color of the theme. While loading it keeps the fill and
// the label gives way to a spinner in the text color: MUI's greys do not show on
// a dark fill.
export const filledButtonSx = (color: "primary" | "error") => ({
  bgcolor: `${color}.main`,
  color: `${color}.contrastText`,
  "&:hover": { bgcolor: `${color}.dark` },
  "&.MuiButton-loading": { bgcolor: `${color}.main`, color: "transparent" },
  "& .MuiButton-loadingIndicator": { color: `${color}.contrastText` },
});

// The main button of a public page or a dialog.
export const primaryButtonSx: SxProps<Theme> = {
  ...filledButtonSx("primary"),
  // No fade between the disabled and the enabled colours: a check made in the
  // middle of it would measure a colour that is neither.
  transition: "none",
  // A loading button is disabled too, but it keeps the fill.
  "&.Mui-disabled:not(.MuiButton-loading)": {
    bgcolor: "mist",
    color: "text.secondary",
  },
};
