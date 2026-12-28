"use client";

import { useAuth0 } from "@auth0/auth0-react";
import LogoutIcon from "@mui/icons-material/Logout";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import PersonOutlinedIcon from "@mui/icons-material/PersonOutlined";
import {
  Avatar,
  IconButton,
  ListItemIcon,
  ListSubheader,
  Menu,
  MenuItem,
} from "@mui/material";
import { useRouter } from "next/navigation";
import * as React from "react";
import { useFlag } from "@/app/portal/flags/FlagsProvider";
import { initialsOf } from "./[nodeId]/person/PersonHeader";

type UserMenuProps = Readonly<{
  // The node whose profile «Perfil» opens; none outside a node (Mi espacio).
  nodeId?: string;
  // The node «Plan y pagos» opens (the plan is the church's): a church, or the
  // only location that stands for one; nothing elsewhere.
  billingChurchId?: string;
}>;

// The signed-in user's avatar with a menu to open their space, the profile, the
// plan of the church (behind the flag of plans and payments) or log out.
export const UserMenu = ({ nodeId, billingChurchId }: UserMenuProps) => {
  const { user, logout } = useAuth0();
  const router = useRouter();
  const plansOn = useFlag("release_plans_and_payments");
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);

  const close = () => setAnchorEl(null);

  const initials = initialsOf(
    user?.given_name ?? user?.name ?? "",
    user?.family_name ?? "",
  );

  const go = (href: string) => {
    close();
    router.push(href);
  };

  return (
    <>
      <IconButton
        id="user-menu-button"
        color="inherit"
        aria-label={user?.name}
        aria-haspopup="true"
        aria-expanded={Boolean(anchorEl)}
        aria-controls={anchorEl ? "user-menu" : undefined}
        onClick={(event) => setAnchorEl(event.currentTarget)}
        sx={{ width: 44, height: 44, p: 0 }}
      >
        <Avatar
          aria-hidden="true"
          sx={{
            width: 34,
            height: 34,
            fontSize: 14,
            fontWeight: 600,
            // The list of Personas colors its avatars on its own, so they differ
            // until ouracademy/srtomy-ui#294.
            bgcolor: "primary.main",
            color: "primary.contrastText",
          }}
        >
          {initials || undefined}
        </Avatar>
      </IconButton>
      <Menu
        id="user-menu"
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={close}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{
          paper: { sx: { width: 280 } },
          list: { "aria-labelledby": "user-menu-button" },
        }}
      >
        {user?.name && (
          <ListSubheader sx={{ lineHeight: 1.4, py: 1, color: "text.primary" }}>
            {user.name}
          </ListSubheader>
        )}
        <MenuItem onClick={() => go("/portal/me")}>
          <ListItemIcon>
            <HomeOutlinedIcon />
          </ListItemIcon>
          Mi espacio
        </MenuItem>
        <MenuItem
          onClick={() =>
            go(nodeId ? `/portal/${nodeId}/profile` : "/portal/profile")
          }
        >
          <ListItemIcon>
            <PersonOutlinedIcon />
          </ListItemIcon>
          Perfil
        </MenuItem>
        {plansOn && billingChurchId && (
          <MenuItem onClick={() => go(`/portal/${billingChurchId}/billing`)}>
            <ListItemIcon>
              <PaymentsOutlinedIcon />
            </ListItemIcon>
            Plan y pagos
          </MenuItem>
        )}
        <MenuItem
          onClick={() => {
            close();
            logout({ logoutParams: { returnTo: window.location.origin } });
          }}
        >
          <ListItemIcon>
            <LogoutIcon />
          </ListItemIcon>
          Cerrar sesión
        </MenuItem>
      </Menu>
    </>
  );
};
