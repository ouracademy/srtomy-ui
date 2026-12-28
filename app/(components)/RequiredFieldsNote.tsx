import { Typography } from "@mui/material";

// What the asterisk of a label means; goes before the first field of a form
// that has one.
export const RequiredFieldsNote = () => (
  <Typography variant="body2" sx={{ color: "text.secondary" }}>
    Los campos con * son obligatorios.
  </Typography>
);
