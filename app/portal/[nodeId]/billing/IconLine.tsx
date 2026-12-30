import { Box } from "@mui/material";
import type { SvgIconProps } from "@mui/material/SvgIcon";
import type { ComponentType, ReactNode } from "react";

// One line of a plan's list. The icon is only for the eye: the words say it all.
export const IconLine = ({
  icon: Icon,
  color,
  children,
}: Readonly<{
  icon: ComponentType<SvgIconProps>;
  color: string;
  children: ReactNode;
}>) => (
  <Box component="li" sx={{ display: "flex", gap: 1.25 }}>
    <Icon aria-hidden="true" fontSize="small" sx={{ mt: "2px", color }} />
    {children}
  </Box>
);
