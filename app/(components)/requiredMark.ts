// The asterisk of a required field, drawn with CSS, for the fields the event
// screens share: there the label's text stays as it was. Set `required` on the
// input itself (slotProps.htmlInput), which is what screen readers announce.
export const requiredMarkSx = {
  // The empty alternative keeps the asterisk out of the field's name.
  "& .MuiInputLabel-root::after, & legend > span::after": {
    content: '" *" / ""',
    color: "error.main",
    // Older Safari drops a `content` with an alternative.
    "@supports not (content: 'x' / '')": { content: '" *"' },
  },
} as const;
