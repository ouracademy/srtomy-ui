"use client";

import ChurchOutlinedIcon from "@mui/icons-material/ChurchOutlined";
import { Box, Button, ButtonBase, Typography } from "@mui/material";
import type { UseFormReturn } from "react-hook-form-mui";
import { useGetOrganizationsById } from "@/app/(api)/generated";
import type { EventDetailFormData } from "@/app/portal/[nodeId]/event/EventForm";
import { PlaceAutocomplete } from "@/app/(components)/EventPlaceAndSpeakers";
import { EventCard, type EventCardPlace } from "./EventCard";

type Form = UseFormReturn<EventDetailFormData>;

// The address of the sede, one click away: it fills the place with it. It is
// not offered when the place already is that address.
const VenueRow = ({
  nodeId,
  form,
}: Readonly<{ nodeId: string; form: Form }>) => {
  const { data: location } = useGetOrganizationsById(nodeId);
  const venue = location?.address;
  if (!venue || form.watch("address") === venue) return null;
  return (
    <ButtonBase
      aria-label={`Usar la dirección de la sede: ${venue}`}
      onClick={() => form.setValue("address", venue, { shouldDirty: true })}
      sx={{
        display: "flex",
        justifyContent: "flex-start",
        gap: 1.5,
        p: 1.25,
        textAlign: "left",
        border: 1,
        borderColor: "divider",
        borderRadius: 3,
      }}
    >
      <ChurchOutlinedIcon fontSize="small" />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          Sede
        </Typography>
        <Typography
          variant="caption"
          sx={{ color: "text.secondary", overflowWrap: "anywhere" }}
        >
          {venue}
        </Typography>
      </Box>
      <Typography variant="body2" sx={{ color: "primary.main" }}>
        Usar
      </Typography>
    </ButtonBase>
  );
};

// The place of an event, from its chip in the header, without opening the whole
// form: write it, take the address of the sede, or leave the event without one.
export const EventPlacePopover = (place: EventCardPlace) => (
  <EventCard
    {...place}
    label="Cambiar el lugar"
    seriesNote="Se repite: al guardar eliges a cuáles eventos aplica."
    isForThisCard={(change) => change.detailsChanged}
    footer={(form) =>
      form.watch("address")?.trim() ? (
        <Button
          color="error"
          size="small"
          onClick={() => form.setValue("address", "", { shouldDirty: true })}
        >
          Quitar lugar
        </Button>
      ) : null
    }
  >
    {(form) => (
      <>
        <PlaceAutocomplete nodeId={place.nodeId} />
        <VenueRow nodeId={place.nodeId} form={form} />
      </>
    )}
  </EventCard>
);
