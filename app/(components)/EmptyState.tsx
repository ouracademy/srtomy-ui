import { Box, Typography } from "@mui/material";
import type { ReactNode } from "react";

type EmptyStateProps = Readonly<{
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
}>;

// What a list or a section says when it has nothing to show.
export const EmptyState = ({
  title,
  description,
  action,
  icon,
}: EmptyStateProps) => (
  <Box
    sx={{
      textAlign: "center",
      border: 1,
      borderStyle: "dashed",
      borderColor: "divider",
      borderRadius: "16px",
      px: 3,
      py: 4,
    }}
  >
    {icon && (
      <Box aria-hidden="true" sx={{ color: "text.secondary", mb: 1 }}>
        {icon}
      </Box>
    )}
    <Typography sx={{ fontWeight: 600 }}>{title}</Typography>
    {description && (
      <Typography variant="body2" sx={{ color: "text.secondary", mt: 0.5 }}>
        {description}
      </Typography>
    )}
    {action && <Box sx={{ mt: 2 }}>{action}</Box>}
  </Box>
);
