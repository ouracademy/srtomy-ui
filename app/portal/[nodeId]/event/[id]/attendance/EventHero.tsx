"use client";

import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { kindLabel } from "@/app/(components)/eventKinds";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import EditIcon from "@mui/icons-material/Edit";
import MoreHorizIcon from "@mui/icons-material/MoreHoriz";
import PlaceOutlinedIcon from "@mui/icons-material/PlaceOutlined";
import {
  Box,
  Button,
  ButtonBase,
  Chip,
  IconButton,
  Menu,
  MenuItem,
  Stack,
  Typography,
} from "@mui/material";
import { useState, type ReactNode } from "react";
import { EditableLabel } from "./EditableLabel";
import { accessLabel, dateRangeLabel, hoursLabel } from "./eventSummary";

type EventHeroProps = Readonly<{
  event: EventResponse;
  // Who can open it through its link; unknown to who cannot manage the event.
  generalAccess?: string;
  canEdit: boolean;
  canDelete: boolean;
  onEdit: () => void;
  // The date and the hours open a small card hanging from them, to change them.
  onEditDate: (chip: HTMLElement) => void;
  onEditHours: (chip: HTMLElement) => void;
  onEditPlace: (chip: HTMLElement) => void;
  // The name opens a small card too.
  onEditTitle: (title: HTMLElement) => void;
  onDelete: () => void;
  // The "Compartir" button, which brings its own dialog.
  share?: ReactNode;
}>;

const pillSx = {
  height: 40,
  bgcolor: "background.paper",
  color: "text.primary",
  fontWeight: 500,
  "& .MuiChip-icon": { color: "text.primary" },
} as const;

// The chip of the kind is white like the others, so the band does not swallow
// it, and takes its color from the kind: indigo for a course, teal for an event.
const courseColor = "#4338CA";
const eventColor = "#0F766E";
const dotSx = { width: 8, height: 8, borderRadius: "50%" } as const;

// The top of the event: a colored band with its name, when and where it is,
// and what can be done with it. The date, the hours and the place open a small
// card to change them.
export const EventHero = ({
  event,
  generalAccess,
  canEdit,
  canDelete,
  onEdit,
  onEditDate,
  onEditHours,
  onEditPlace,
  onEditTitle,
  onDelete,
  share,
}: EventHeroProps) => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const access = accessLabel(generalAccess);
  const kindColor = event.isACourse ? courseColor : eventColor;
  const pill = (
    icon: ReactNode,
    label: string,
    open: (chip: HTMLElement) => void = onEdit,
  ) => (
    <Chip
      icon={icon as React.ReactElement}
      label={canEdit ? <EditableLabel>{label}</EditableLabel> : label}
      sx={pillSx}
      {...(canEdit
        ? {
            onClick: (click: React.MouseEvent<HTMLElement>) =>
              open(click.currentTarget),
          }
        : {})}
    />
  );

  return (
    <Box
      component="header"
      sx={{
        borderRadius: 4,
        border: 1,
        borderColor: "divider",
        p: { xs: 2.5, md: 4 },
        minHeight: 220,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        gap: 5,
        background:
          "linear-gradient(120deg, #DBEAFE 0%, #E0E7FF 45%, #F5F3FF 100%)",
      }}
    >
      <Stack
        direction="row"
        useFlexGap
        spacing={1.5}
        sx={{
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
        }}
      >
        <Stack spacing={1} sx={{ alignItems: "flex-start" }}>
          {access && (
            <Chip
              label={access}
              sx={{ bgcolor: "background.paper", fontWeight: 500 }}
            />
          )}
          {/* Only to tell it; the type is chosen when creating and never changes. */}
          <Chip
            label={kindLabel(event.isACourse ? 1 : 0)}
            icon={<Box sx={{ ...dotSx, bgcolor: kindColor }} />}
            sx={{
              ...pillSx,
              height: 32,
              color: kindColor,
              border: 1.5,
              borderColor: kindColor,
            }}
          />
        </Stack>
        <Stack
          direction="row"
          spacing={1.25}
          useFlexGap
          sx={{
            flexWrap: "wrap",
          }}
        >
          {share}
          {canEdit && (
            <Button
              variant="contained"
              startIcon={<EditIcon />}
              onClick={onEdit}
              sx={{ height: 44, borderRadius: 3 }}
            >
              Editar
            </Button>
          )}
          {canDelete && (
            <>
              <IconButton
                aria-label="Más acciones"
                aria-haspopup="menu"
                onClick={(click) => setAnchor(click.currentTarget)}
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: 3,
                  border: 1,
                  borderColor: "divider",
                  bgcolor: "background.paper",
                }}
              >
                <MoreHorizIcon />
              </IconButton>
              <Menu
                anchorEl={anchor}
                open={Boolean(anchor)}
                onClose={() => setAnchor(null)}
              >
                <MenuItem
                  onClick={() => {
                    setAnchor(null);
                    onDelete();
                  }}
                  sx={{ color: "error.main" }}
                >
                  Eliminar
                </MenuItem>
              </Menu>
            </>
          )}
        </Stack>
      </Stack>
      <Stack spacing={2}>
        <Typography
          variant="h3"
          component="h1"
          sx={{ fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.1 }}
        >
          {canEdit ? (
            <ButtonBase
              onClick={(click) => onEditTitle(click.currentTarget)}
              sx={{
                font: "inherit",
                letterSpacing: "inherit",
                textAlign: "left",
                textDecoration: "underline dashed",
                textDecorationColor: "rgba(0, 0, 0, 0.35)",
                textUnderlineOffset: "0.15em",
                borderRadius: 1,
              }}
            >
              {event.title}
            </ButtonBase>
          ) : (
            event.title
          )}
        </Typography>
        <Stack
          direction="row"
          spacing={1.25}
          useFlexGap
          sx={{
            flexWrap: "wrap",
          }}
        >
          {pill(
            <CalendarMonthIcon />,
            dateRangeLabel(event.start, event.end),
            onEditDate,
          )}
          {event.start &&
            event.end &&
            pill(
              <AccessTimeIcon />,
              hoursLabel(event.start, event.end),
              onEditHours,
            )}
          {event.address &&
            pill(<PlaceOutlinedIcon />, event.address, onEditPlace)}
        </Stack>
      </Stack>
    </Box>
  );
};
