import Button from "@mui/material/Button";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { palette } from "@/app/src/palette";
import { primaryButtonSx } from "./buttonStyles";
import { renderWithTheme } from "./renderWithTheme.test-utils";

afterEach(cleanup);

describe("primaryButtonSx", () => {
  it("fills the button with ink", () => {
    renderWithTheme(<Button sx={primaryButtonSx}>Inscribirme</Button>);

    expect(screen.getByRole("button", { name: "Inscribirme" })).toHaveStyle({
      backgroundColor: palette.ink,
      color: palette.paper,
    });
  });

  it("greys out a disabled button with readable text", () => {
    renderWithTheme(
      <Button variant="contained" sx={primaryButtonSx} disabled>
        Inscribirme
      </Button>,
    );

    expect(screen.getByRole("button", { name: "Inscribirme" })).toHaveStyle({
      backgroundColor: palette.mist,
      color: palette.inkSoft,
    });
  });

  it("while loading keeps the ink fill and swaps the label for a paper spinner", () => {
    renderWithTheme(
      <Button variant="contained" sx={primaryButtonSx} loading>
        Inscribirme
      </Button>,
    );

    expect(screen.getByRole("button", { name: "Inscribirme" })).toHaveStyle({
      backgroundColor: palette.ink,
      color: "rgba(0, 0, 0, 0)",
    });
    expect(screen.getByRole("progressbar")).toHaveStyle({
      color: palette.paper,
    });
  });
});
