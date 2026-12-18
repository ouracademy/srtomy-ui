// For a date or time picker: it opens as a dialog in the middle of the screen,
// with its Cancel and OK buttons, instead of a pop-up under its field. A pop-up
// does not always have room, and its buttons end up off the screen; this media
// query never matches, so the picker is always in its dialog mode.
export const pickerAsDialog = {
  desktopModeMediaQuery: "@media not all",
} as const;
