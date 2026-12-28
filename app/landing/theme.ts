import { createTheme } from "@mui/material/styles";
import theme from "@/app/src/theme";

// The portal's look, with the bigger buttons a public page calls for.
export const landingTheme = createTheme(theme, {
  components: {
    MuiButton: {
      styleOverrides: {
        sizeLarge: {
          minHeight: 56,
          borderRadius: 14,
          paddingInline: 28,
          fontSize: "1.125rem",
        },
      },
    },
  },
});
