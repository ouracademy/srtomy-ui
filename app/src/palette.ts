// The «Medianoche» brand palette (ouracademy/srtomy-ui#291), light theme only.
// The theme (theme.ts) and the installed app's colors (site.ts, manifest.ts)
// read it; screens that still write their own colors move to it in
// ouracademy/srtomy-ui#294. palette.test.ts pins the contrast each pair promises.
export const palette = {
  // Main brand color: text, main button and top bar.
  ink: "#0A0A0A",
  // Secondary text.
  inkSoft: "#52525B",
  // Help text and placeholders, only on paper or surface.
  inkMuted: "#71717A",
  paper: "#FFFFFF",
  // Cards, dialogs, tables and fields.
  surface: "#FFFFFF",
  // Alternate sections, selected row, hover.
  mist: "#F4F4F5",
  // Decorative dividers; too faint for the border of a control.
  line: "#E4E4E7",
  // Border of fields, checkboxes and controls.
  lineStrong: "#8E8E96",
  // Dark sections of the landing and side menu of the portal.
  night: "#0A0A0A",
  nightRaised: "#18181B",
  nightLine: "#27272A",
  nightSoft: "#A1A1AA",
  // The accent: only as a fill, with ink text on it.
  yellow: "#FACC15",
  yellowSoft: "#FEF9C3",
  // The accent when it has to be read on a light background.
  yellowText: "#854D0E",
  // States. The soft one is the background of a notice.
  danger: "#B42318",
  dangerSoft: "#FEF3F2",
  warning: "#B54708",
  warningSoft: "#FFFAEB",
  success: "#067647",
  successSoft: "#ECFDF3",
  info: "#175CD3",
  infoSoft: "#EFF8FF",
  // Categories (avatars, event types, chart series), used in this order.
  catTeal: "#0F766E",
  catIndigo: "#4338CA",
  catPlum: "#9B2C6B",
  catRust: "#B23F12",
  catSlate: "#4E5D78",
  catBronze: "#7A5600",
} as const;

export type ColorName = keyof typeof palette;
