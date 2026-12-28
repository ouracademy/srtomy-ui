import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import type { SxProps, Theme } from "@mui/material/styles";
import type { ReactNode } from "react";

// The side margin of every band of the landing: its content is 1160px at most.
export const gutter = "max(20px, calc(50% - 580px))";

type BandProps = Readonly<{
  id?: string;
  children: ReactNode;
  sx?: SxProps<Theme>;
}>;

// A full-width stripe of the page.
export function Band({ id, children, sx }: BandProps) {
  return (
    <Box
      component="section"
      id={id}
      sx={[
        { px: gutter, py: { xs: 8, md: 12 } },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {children}
    </Box>
  );
}

export function BandTitle({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <Typography
      component="h2"
      sx={{
        maxWidth: "20ch",
        fontSize: { xs: 36, md: 52 },
        fontWeight: 600,
        lineHeight: 1.05,
        letterSpacing: "-0.035em",
      }}
    >
      {children}
    </Typography>
  );
}
