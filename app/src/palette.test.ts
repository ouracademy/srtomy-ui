import { getContrastRatio } from "@mui/material/styles";
import { describe, expect, it } from "vitest";
import { palette, type ColorName } from "./palette";

type Pair = readonly [ColorName, ColorName];

const TEXT: Pair[] = [
  ["ink", "paper"],
  ["ink", "surface"],
  ["ink", "yellow"],
  ["ink", "yellowSoft"],
  ["inkSoft", "paper"],
  ["inkSoft", "mist"],
  ["inkMuted", "paper"],
  ["inkMuted", "surface"],
  ["paper", "ink"],
  // The hover of a filled primary button (theme.ts).
  ["paper", "inkSoft"],
  ["paper", "night"],
  ["paper", "nightRaised"],
  ["nightSoft", "night"],
  ["nightSoft", "nightRaised"],
  ["yellowText", "paper"],
  ["yellowText", "yellowSoft"],
  ["danger", "paper"],
  ["danger", "dangerSoft"],
  ["paper", "danger"],
  ["warning", "paper"],
  ["warning", "warningSoft"],
  ["success", "paper"],
  ["success", "successSoft"],
  ["info", "paper"],
  ["info", "infoSoft"],
  ["paper", "catTeal"],
  ["paper", "catIndigo"],
  ["paper", "catPlum"],
  ["paper", "catRust"],
  ["paper", "catSlate"],
  ["paper", "catBronze"],
];

const BORDERS_AND_CONTROLS: Pair[] = [["lineStrong", "paper"]];

describe("the brand palette meets WCAG AA", () => {
  it.each(TEXT)("text %s on %s reaches 4.5:1", (text, background) => {
    expect(
      getContrastRatio(palette[text], palette[background]),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it.each(BORDERS_AND_CONTROLS)(
    "the border %s on %s reaches 3:1",
    (border, background) => {
      expect(
        getContrastRatio(palette[border], palette[background]),
      ).toBeGreaterThanOrEqual(3);
    },
  );
});
