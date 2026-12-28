"use client";

import type { ReactNode } from "react";
import CameraAltOutlined from "@mui/icons-material/CameraAltOutlined";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import {
  Avatar,
  Box,
  Button,
  IconButton,
  Tooltip,
  Typography,
} from "@mui/material";
import NextLink from "next/link";
import { useWatch } from "react-hook-form-mui";
import {
  effectiveMemberState,
  type MemberState,
} from "@/app/(components)/memberState";
import { PageHeader } from "@/app/(components)/PageHeader";
import { StatusTag } from "@/app/(components)/StatusTag";
import { MemberStateTag } from "./MemberStateTag";
import { toneFor } from "./PersonAvatar";
import type { PositionChoice } from "./positionSelection";

export const initialsOf = (firstName: string, lastName: string) =>
  [firstName, lastName]
    .map((part) => part.trim().charAt(0).toUpperCase())
    .join("");

type PersonHeaderProps = Readonly<{
  // A title of its own, for a person who is not registered yet. Without it the
  // header shows who is being edited.
  title?: string;
  subtitle: ReactNode;
  back?: Readonly<{ href: string; label: string }>;
  // What the person's avatar takes its color from, as in the list.
  avatarKey?: string;
  // Buttons on the right, such as deleting the person.
  actions?: ReactNode;
}>;

// Who is being edited: their photo (soon), their name as typed, how they stand
// and the actions on the person. Must be inside the form, it reads from it. Its
// parts are items of a wrapping flex row of the parent, so the actions can stay
// on screen along the whole form on a phone.
export const PersonHeader = ({
  title,
  subtitle,
  back,
  avatarKey,
  actions,
}: PersonHeaderProps) => {
  const [firstName = "", lastName = "", memberState, positions = []] = useWatch(
    {
      name: ["firstName", "lastName", "memberState", "positions"],
    },
  ) as [string?, string?, MemberState?, PositionChoice[]?];
  const name = `${firstName} ${lastName}`.trim();

  return (
    <>
      {back && (
        <Box sx={{ width: "100%" }}>
          <Button
            component={NextLink}
            href={back.href}
            color="inherit"
            startIcon={<ChevronLeftIcon />}
            sx={{ color: "text.secondary", ml: -1, px: 1 }}
          >
            {back.label}
          </Button>
        </Box>
      )}
      <Box sx={{ flex: "1 1 320px", minWidth: 0 }}>
        {title ? (
          <Box sx={{ "& > header": { mb: 0 } }}>
            <PageHeader title={title} subtitle={subtitle} />
          </Box>
        ) : (
          <Box sx={{ display: "flex", alignItems: "center", gap: 2.25 }}>
            <Box sx={{ position: "relative", flex: "none" }}>
              <Avatar
                sx={{
                  width: 72,
                  height: 72,
                  fontSize: 25,
                  fontWeight: 600,
                  bgcolor: toneFor(avatarKey ?? name),
                  color: "primary.contrastText",
                }}
                alt={name}
              >
                {initialsOf(firstName, lastName) || undefined}
              </Avatar>
              <Tooltip title="Estamos trabajando en ello">
                {/* aria-disabled, not disabled, so the tooltip also shows on focus. */}
                <IconButton
                  aria-label="Subir foto de la persona (próximamente)"
                  aria-disabled="true"
                  size="small"
                  disableRipple
                  sx={{
                    position: "absolute",
                    right: -16,
                    bottom: -12,
                    width: 44,
                    height: 44,
                    "& svg": {
                      boxSizing: "content-box",
                      p: 0.5,
                      borderRadius: "50%",
                      bgcolor: "background.paper",
                      border: 1,
                      borderColor: "divider",
                    },
                    color: "text.secondary",
                    cursor: "not-allowed",
                    "&:hover": { bgcolor: "transparent" },
                  }}
                >
                  <CameraAltOutlined fontSize="small" />
                </IconButton>
              </Tooltip>
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="h4" component="h1">
                {name || "Nueva persona"}
              </Typography>
              <Typography variant="body2" sx={{ color: "text.secondary" }}>
                {subtitle}
              </Typography>
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 1 }}>
                {memberState && (
                  <MemberStateTag
                    state={effectiveMemberState(memberState, positions.length)}
                  />
                )}
                {positions.map((position) => (
                  <StatusTag key={position.label}>{position.label}</StatusTag>
                ))}
              </Box>
            </Box>
          </Box>
        )}
      </Box>
      {actions && (
        <Box
          sx={{
            display: "flex",
            gap: 1,
            width: { xs: "100%", sm: "auto" },
            py: 1,
            // Under the top bar of a phone, so saving stays within reach.
            position: { xs: "sticky", sm: "static" },
            top: 56,
            zIndex: 2,
            bgcolor: "background.default",
            "& > *": { flex: { xs: 1, sm: "none" } },
          }}
        >
          {actions}
        </Box>
      )}
    </>
  );
};
