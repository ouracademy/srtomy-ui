import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Card from "@mui/material/Card";
import Dialog from "@mui/material/Dialog";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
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

describe("the shape of the portal's controls", () => {
  it("writes buttons as they are, with a 44px touch target", () => {
    renderWithTheme(<Button variant="contained">Guardar</Button>);

    expect(screen.getByRole("button")).toHaveStyle({
      textTransform: "none",
      minHeight: "44px",
      borderRadius: "10px",
    });
  });

  it("borders an outlined button with the control gray, not a faded ink", () => {
    renderWithTheme(<Button variant="outlined">Exportar</Button>);

    expect(screen.getByRole("button")).toHaveStyle({
      borderColor: palette.lineStrong,
    });
  });

  it("rounds a card to 16px with a line instead of a shadow", () => {
    renderWithTheme(<Card>tarjeta</Card>);

    expect(screen.getByText("tarjeta")).toHaveStyle({
      borderRadius: "16px",
      borderColor: palette.line,
    });
  });

  it("rounds a dialog to 20px", () => {
    renderWithTheme(
      <Dialog open>
        <p>diálogo</p>
      </Dialog>,
    );

    expect(screen.getByRole("dialog")).toHaveStyle({ borderRadius: "20px" });
  });

  it("titles a page at 600 weight", () => {
    renderWithTheme(
      <Typography variant="h4" component="h1">
        Personas
      </Typography>,
    );

    expect(screen.getByRole("heading")).toHaveStyle({ fontWeight: "600" });
  });
});

it("writes a bare button in the page's font", () => {
  renderWithTheme(
    <div style={{ fontFamily: "Prueba" }}>
      <ButtonBase>Sede Central</ButtonBase>
    </div>,
  );

  expect(screen.getByRole("button")).toHaveStyle({ fontFamily: "Prueba" });
});

it("paints the mark of a required field in the danger color", () => {
  renderWithTheme(<TextField label="Nombre" required />);

  expect(screen.getByText("*", { selector: "label span" })).toHaveStyle({
    color: palette.danger,
  });
});
