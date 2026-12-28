"use client";

import PersonOutlinedIcon from "@mui/icons-material/PersonOutlined";
import { Box, Divider, List, SvgIcon, Typography } from "@mui/material";
import type { ReactNode } from "react";
import { siteName } from "@/app/site";
import type { OrganizationNode } from "@/app/(components)/organizationTree";
import { OrganizationSwitcher } from "./OrganizationSwitcher";
import { PortalMenu, PortalMenuLink, type PortalMenuItem } from "./PortalMenu";

export const mySpaceItem: PortalMenuItem = {
  label: "Mi espacio",
  href: "/portal/me",
  Icon: PersonOutlinedIcon,
};

const BowTie = () => (
  <SvgIcon viewBox="0 0 48 24" sx={{ width: 32, height: 16 }}>
    <path d="M2 4Q14 8 19 10V14Q14 16 2 20Q0 12 2 4Z" />
    <rect x="19.5" y="9" width="9" height="6" rx="1.5" />
    <path d="M46 4Q34 8 29 10V14Q34 16 46 20Q48 12 46 4Z" />
  </SvgIcon>
);

type SideMenuProps = Readonly<{
  path: OrganizationNode[];
  items: readonly PortalMenuItem[];
  activeHref?: string;
  onSwitch: () => void;
  aside?: ReactNode;
}>;

// The dark side menu of wide screens.
export const SideMenu = ({
  path,
  items,
  activeHref,
  onSwitch,
  aside,
}: SideMenuProps) => (
  <Box
    component="nav"
    aria-label="Navegación"
    sx={{
      display: { xs: "none", md: "flex" },
      flexDirection: "column",
      width: 256,
      flexShrink: 0,
      position: "sticky",
      top: 0,
      height: "100dvh",
      overflowY: "auto",
      px: 1.5,
      py: 2,
      bgcolor: "night.main",
      color: "common.white",
    }}
  >
    <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, px: 1.5 }}>
      <BowTie />
      <Typography sx={{ fontWeight: 600 }}>{siteName}</Typography>
    </Box>
    <Box sx={{ mt: 2, mb: 1.5 }}>
      <OrganizationSwitcher path={path} onClick={onSwitch} variant="menu" />
    </Box>
    {items.length > 0 && <PortalMenu items={items} activeHref={activeHref} />}
    {aside && <Box sx={{ color: "night.soft" }}>{aside}</Box>}
    <Box sx={{ mt: "auto", pt: 1.5 }}>
      <Divider sx={{ borderColor: "night.line", mb: 1 }} />
      <List disablePadding>
        <PortalMenuLink
          item={mySpaceItem}
          active={activeHref === mySpaceItem.href}
        />
      </List>
      <Typography
        variant="caption"
        sx={{ display: "block", px: 1.5, color: "night.soft" }}
      >
        &copy;Oveja fiel all right reserved
      </Typography>
    </Box>
  </Box>
);
