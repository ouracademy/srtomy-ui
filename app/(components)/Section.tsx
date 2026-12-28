import Container from "@mui/material/Container";
import type { SxProps, Theme } from "@mui/material/styles";
import type { ReactNode } from "react";

type WrapProps = Readonly<{ children: ReactNode; sx?: SxProps<Theme> }>;

// Centered column with the same responsive side gutter in every section.
export function Wrap({ children, sx }: WrapProps) {
  return (
    <Container
      maxWidth="lg"
      disableGutters
      sx={[{ px: "clamp(16px,4vw,48px)" }, ...(Array.isArray(sx) ? sx : [sx])]}
    >
      {children}
    </Container>
  );
}
