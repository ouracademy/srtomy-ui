"use client";

import CloseIcon from "@mui/icons-material/Close";
import MenuIcon from "@mui/icons-material/Menu";
import {
  Box,
  ButtonBase,
  Drawer,
  GlobalStyles,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
} from "@mui/material";
import NextLink from "next/link";
import * as React from "react";
import type { PortalMenuItem } from "./PortalMenu";
import { mySpaceItem } from "./SideMenu";

const tabSx = {
  display: "flex",
  flexDirection: "column",
  justifyContent: "center",
  gap: 0.5,
  minHeight: 54,
  minWidth: 0,
  borderRadius: "10px",
  fontSize: 12,
  fontWeight: 500,
} as const;

const tone = (active: boolean) => ({
  ...tabSx,
  color: active ? "secondary.main" : "night.soft",
});

// The phone's menu: a fixed bar with the sections used the most, and a sheet
// with the rest behind «Más».
export const BottomBar = ({
  items,
  activeHref,
}: Readonly<{ items: readonly PortalMenuItem[]; activeHref?: string }>) => {
  const [more, setMore] = React.useState(false);
  const tabs = items
    .flatMap((item) => (item.tab ? [{ ...item, tab: item.tab }] : []))
    .sort((a, b) => a.tab.position - b.tab.position);
  const rest = [...items.filter((item) => !item.tab), mySpaceItem];
  const elsewhere = !tabs.some((item) => item.href === activeHref);
  const close = () => setMore(false);

  return (
    <>
      {/* The content and the snackbar leave this room under themselves. */}
      <GlobalStyles
        styles={(theme) => ({
          [theme.breakpoints.down("md")]: {
            ":root": {
              "--bottom-bar": "calc(68px + env(safe-area-inset-bottom))",
            },
          },
        })}
      />
      <Box
        component="nav"
        aria-label="Menú del celular"
        sx={{
          display: { xs: "grid", md: "none" },
          gridAutoFlow: "column",
          gridAutoColumns: "minmax(0, 1fr)",
          position: "fixed",
          zIndex: "appBar",
          left: 0,
          right: 0,
          bottom: 0,
          px: 0.75,
          pt: 0.75,
          pb: "calc(8px + env(safe-area-inset-bottom))",
          bgcolor: "night.main",
        }}
      >
        {tabs.map(({ href, Icon, tab }) => (
          <ButtonBase
            key={href}
            component={NextLink}
            href={href}
            aria-current={href === activeHref ? "page" : undefined}
            sx={tone(href === activeHref)}
          >
            <Icon />
            {tab.label}
          </ButtonBase>
        ))}
        <ButtonBase
          aria-haspopup="dialog"
          aria-expanded={more}
          onClick={() => setMore(true)}
          sx={tone(elsewhere)}
        >
          <MenuIcon />
          Más
        </ButtonBase>
      </Box>
      <Drawer
        anchor="bottom"
        open={more}
        onClose={close}
        slotProps={{
          paper: {
            role: "dialog",
            "aria-modal": true,
            "aria-label": "Más opciones",
            sx: {
              borderRadius: "20px 20px 0 0",
              maxHeight: "85dvh",
              px: 1.5,
              pt: 2,
              pb: "calc(24px + env(safe-area-inset-bottom))",
            },
          },
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", pl: 1.5 }}>
          <Typography variant="h6" component="h2" sx={{ flex: 1 }}>
            Más
          </Typography>
          <IconButton aria-label="Cerrar" onClick={close}>
            <CloseIcon />
          </IconButton>
        </Box>
        <List disablePadding>
          {rest.map(({ label, href, Icon }) => (
            <ListItem key={href} disablePadding>
              <ListItemButton
                component={NextLink}
                href={href}
                onClick={close}
                aria-current={href === activeHref ? "page" : undefined}
                selected={href === activeHref}
                sx={{ gap: 1.5, minHeight: 50, borderRadius: "10px" }}
              >
                <ListItemIcon sx={{ minWidth: 0, color: "inherit" }}>
                  <Icon fontSize="small" />
                </ListItemIcon>
                <ListItemText primary={label} />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
      </Drawer>
    </>
  );
};
