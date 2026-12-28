import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import { Box, Button, Typography } from "@mui/material";
import NextLink from "next/link";
import type { ReactNode } from "react";

type PageHeaderProps = Readonly<{
  title: ReactNode;
  subtitle?: ReactNode;
  // Buttons at the right; under the title on a phone.
  actions?: ReactNode;
  back?: Readonly<{ href: string; label: string }>;
}>;

// The top of a screen of the portal: its title, what it is for and its actions.
export const PageHeader = ({
  title,
  subtitle,
  actions,
  back,
}: PageHeaderProps) => (
  <Box component="header" sx={{ mb: 3.5 }}>
    {back && (
      <Button
        component={NextLink}
        href={back.href}
        color="inherit"
        startIcon={<ChevronLeftIcon />}
        sx={{ color: "text.secondary", ml: -1, px: 1, mb: 0.5 }}
      >
        {back.label}
      </Button>
    )}
    <Box
      sx={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "flex-end",
        justifyContent: "space-between",
        gap: 2,
      }}
    >
      <Box sx={{ minWidth: 0, flex: "1 1 240px" }}>
        <Typography variant="h4" component="h1">
          {title}
        </Typography>
        {subtitle && (
          <Typography sx={{ color: "text.secondary", mt: 0.5 }}>
            {subtitle}
          </Typography>
        )}
      </Box>
      {actions && (
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>{actions}</Box>
      )}
    </Box>
  </Box>
);
