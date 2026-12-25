import type { SxProps, Theme } from "@mui/material/styles";

// A button filled with a color of the theme. While loading, the label gives way
// to a spinner in the text color: MUI's grey one does not show on a dark fill.
export const filledButtonSx = (color: "primary" | "error") => ({
  bgcolor: `${color}.main`,
  color: `${color}.contrastText`,
  "&:hover": { bgcolor: `${color}.dark` },
  "&.MuiButton-loading": { color: "transparent" },
  "& .MuiButton-loadingIndicator": { color: `${color}.contrastText` },
});

// The main button of a public page or a dialog.
export const primaryButtonSx: SxProps<Theme> = {
  bgcolor: "primary.main",
  // No fade between the disabled and the enabled colours: a check made in the
  // middle of it would measure a colour that is neither.
  transition: "none",
  color: "primary.contrastText",
  "&:hover": { bgcolor: "primary.dark" },
  "&.Mui-disabled": { bgcolor: "mist", color: "text.secondary" },
};
