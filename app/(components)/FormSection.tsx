import type { ReactNode } from "react";
import { Box, Typography } from "@mui/material";

type FormSectionProps = Readonly<{
  title: string;
  description: string;
  children: ReactNode;
}>;

// A block of a form under a dividing line: what it asks for and why at the left,
// its fields at the right; stacked on narrower screens.
export const FormSection = ({
  title,
  description,
  children,
}: FormSectionProps) => (
  <Box
    component="section"
    sx={{
      display: "grid",
      gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "240px minmax(0, 1fr)" },
      gap: { xs: 2, md: 4 },
      py: 3.5,
      borderTop: 1,
      borderColor: "divider",
    }}
  >
    <Box>
      <Typography variant="h6" component="h2">
        {title}
      </Typography>
      <Typography variant="body2" sx={{ color: "text.secondary", mt: 0.5 }}>
        {description}
      </Typography>
    </Box>
    <Box sx={{ minWidth: 0 }}>{children}</Box>
  </Box>
);
