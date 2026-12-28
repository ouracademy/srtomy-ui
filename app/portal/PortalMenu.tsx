"use client";

import Box from "@mui/material/Box";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Typography from "@mui/material/Typography";
import type { SvgIconComponent } from "@mui/icons-material";
import NextLink from "next/link";

export type PortalMenuItem = Readonly<{
  label: string;
  href: string;
  Icon: SvgIconComponent;
  exact?: boolean;
  also?: readonly string[];
  // Listed under «Administrar».
  admin?: boolean;
  // In the phone's bottom bar, with a short label; the rest go under «Más».
  tab?: Readonly<{ label: string; position: number }>;
}>;

// One row of the dark side menu.
export const PortalMenuLink = ({
  item: { label, href, Icon },
  active,
}: Readonly<{ item: PortalMenuItem; active: boolean }>) => (
  <ListItem disablePadding sx={{ mb: 0.5 }}>
    <ListItemButton
      component={NextLink}
      href={href}
      aria-current={active ? "page" : undefined}
      sx={{
        gap: 1.5,
        minHeight: 44,
        px: 1.5,
        borderRadius: "10px",
        color: active ? "common.white" : "night.soft",
        bgcolor: active ? "night.raised" : "transparent",
        "&:hover": { bgcolor: "night.raised", color: "common.white" },
      }}
    >
      <ListItemIcon sx={{ minWidth: 0, color: "inherit" }}>
        <Icon fontSize="small" />
      </ListItemIcon>
      <ListItemText
        primary={label}
        slotProps={{ primary: { sx: { fontSize: 15, fontWeight: 500 } } }}
      />
      {active && (
        <Box
          aria-hidden="true"
          sx={{
            width: 8,
            height: 8,
            flexShrink: 0,
            borderRadius: "50%",
            bgcolor: "secondary.main",
          }}
        />
      )}
    </ListItemButton>
  </ListItem>
);

// The sections of the side menu, with those of administration apart.
export const PortalMenu = ({
  items,
  activeHref,
}: Readonly<{ items: readonly PortalMenuItem[]; activeHref?: string }>) => {
  const rows = (list: readonly PortalMenuItem[]) =>
    list.map((item) => (
      <PortalMenuLink
        key={item.href}
        item={item}
        active={item.href === activeHref}
      />
    ));
  const admin = items.filter((item) => item.admin);

  return (
    <List aria-label="Menú principal" disablePadding>
      {rows(items.filter((item) => !item.admin))}
      {admin.length > 0 && (
        <ListItem disablePadding sx={{ display: "block" }}>
          <Typography
            variant="body2"
            aria-hidden="true"
            sx={{ color: "night.soft", px: 1.5, pt: 2, pb: 0.75 }}
          >
            Administrar
          </Typography>
          <List aria-label="Administrar" disablePadding>
            {rows(admin)}
          </List>
        </ListItem>
      )}
    </List>
  );
};
