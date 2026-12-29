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
  Chip,
  IconButton,
  Menu,
  MenuItem,
  Stack,
  Typography,
} from "@mui/material";
import { useState, type ReactNode } from "react";
import { TextFieldElement, useFormContext } from "react-hook-form-mui";
import { EventPlaceField } from "@/app/(components)/EventPlaceAndSpeakers";
import { eventRange } from "@/app/(components)/eventRange";
import type { EventDetailFormData } from "@/app/portal/[nodeId]/event/EventForm";
import { EventDatePopover } from "./EventDatePopover";
import { EventHoursPopover } from "./EventHoursPopover";
import { accessLabel, dateRangeLabel, hoursLabel } from "./eventSummary";

type EventHeroProps = Readonly<{
  nodeId: string;
  event: EventResponse;
  // Who can open it through its link; unknown to who cannot manage the event.
  generalAccess?: string;
  canEdit: boolean;
  canDelete: boolean;
  // The screen is being edited: the name, the date, the hours and the place are
  // fields of its form (the header must be inside it).
  editing: boolean;
  onEdit: () => void;
  // Cancel and save, in place of the usual buttons while editing. On a narrow
  // screen they are at the bottom, so there is nothing here.
  editActions?: ReactNode;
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

// The name, the date, the hours and the place of the event as fields of the
// form of the screen. The date and the hours open a small card, which only
// changes the form; they show what the form says, not what was saved.
const HeroFields = ({
  nodeId,
  event,
}: Readonly<{ nodeId: string; event: EventResponse }>) => {
  const { watch } = useFormContext<EventDetailFormData>();
  const [card, setCard] = useState<{
    field: "date" | "hours";
    anchor: HTMLElement;
  } | null>(null);
  const { start, end } = eventRange(watch());
  const open =
    (field: "date" | "hours") => (click: React.MouseEvent<HTMLElement>) =>
      setCard({ field, anchor: click.currentTarget });

  return (
    <Stack spacing={2}>
      <TextFieldElement
        name="name"
        fullWidth
        placeholder="Nombre del evento"
        slotProps={{ htmlInput: { "aria-label": "Nombre" } }}
        sx={{
          "& .MuiInputBase-root": {
            bgcolor: "background.paper",
            borderRadius: 3,
            fontWeight: 700,
            fontSize: { xs: "1.5rem", md: "2.25rem" },
          },
        }}
      />
      <Stack
        direction="row"
        spacing={1.25}
        useFlexGap
        sx={{ flexWrap: "wrap" }}
      >
        <Chip
          icon={<CalendarMonthIcon />}
          label={dateRangeLabel(start, end)}
          onClick={open("date")}
          sx={pillSx}
        />
        <Chip
          icon={<AccessTimeIcon />}
          label={hoursLabel(start, end) || "Sin hora"}
          onClick={open("hours")}
          sx={pillSx}
        />
      </Stack>
      <Box sx={{ maxWidth: 480 }}>
        <Stack spacing={0.5}>
          <EventPlaceField nodeId={nodeId} />
        </Stack>
      </Box>
      {card?.field === "date" && (
        <EventDatePopover
          event={event}
          anchor={card.anchor}
          close={() => setCard(null)}
        />
      )}
      {card?.field === "hours" && (
        <EventHoursPopover anchor={card.anchor} close={() => setCard(null)} />
      )}
    </Stack>
  );
};

// The top of the event: a colored band with its name, when and where it is,
// and what can be done with it. When the screen is edited, the name, the date,
// the hours and the place become fields.
export const EventHero = ({
  nodeId,
  event,
  generalAccess,
  canEdit,
  canDelete,
  editing,
  onEdit,
  editActions,
  onDelete,
  share,
}: EventHeroProps) => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const access = accessLabel(generalAccess);
  const kindColor = event.isACourse ? courseColor : eventColor;
  const pill = (icon: ReactNode, label: string) => (
    <Chip icon={icon as React.ReactElement} label={label} sx={pillSx} />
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
          {editing ? (
            editActions
          ) : (
            <>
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
            </>
          )}
        </Stack>
      </Stack>
      {editing ? (
        <HeroFields nodeId={nodeId} event={event} />
      ) : (
        <Stack spacing={2}>
          <Typography
            variant="h3"
            component="h1"
            sx={{ fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.1 }}
          >
            {event.title}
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
            )}
            {event.start &&
              event.end &&
              pill(<AccessTimeIcon />, hoursLabel(event.start, event.end))}
            {event.address && pill(<PlaceOutlinedIcon />, event.address)}
          </Stack>
        </Stack>
      )}
    </Box>
  );
};
