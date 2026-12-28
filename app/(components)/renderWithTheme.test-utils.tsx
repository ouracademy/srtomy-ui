import { ThemeProvider } from "@mui/material/styles";
import { render } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import theme from "@/app/src/theme";

const PortalTheme = ({ children }: Readonly<{ children: ReactNode }>) => (
  <ThemeProvider theme={theme}>{children}</ThemeProvider>
);

// The shared buttons take their colors from the portal theme, as in the app.
export const renderWithTheme = (ui: ReactElement) =>
  render(ui, { wrapper: PortalTheme });
