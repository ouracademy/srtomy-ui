import { Typography } from "@mui/material";
import type { ReactNode } from "react";

// The small uppercase title above a block of a form.
export const FormCaption = ({
  id,
  children,
}: Readonly<{ id?: string; children: ReactNode }>) => (
  <Typography
    id={id}
    component="p"
    variant="caption"
    sx={{
      color: "text.secondary",
      fontWeight: 600,
      letterSpacing: "0.08em",
      textTransform: "uppercase",
    }}
  >
    {children}
  </Typography>
);
