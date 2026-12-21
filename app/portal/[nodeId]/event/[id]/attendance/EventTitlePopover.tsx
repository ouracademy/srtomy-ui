"use client";

import { TextFieldElement } from "react-hook-form-mui";
import { filledTextFieldSx } from "@/app/(components)/filledField";
import { EventCard, type EventCardPlace } from "./EventCard";

// The name of an event, from its title in the header, without opening the
// whole form.
export const EventTitlePopover = (place: EventCardPlace) => (
  <EventCard
    {...place}
    label="Cambiar el nombre"
    seriesNote="Se repite: al guardar eliges a cuáles eventos aplica."
    isForThisCard={(change) => change.detailsChanged}
  >
    {() => (
      <TextFieldElement
        name="name"
        label="Nombre"
        variant="filled"
        fullWidth
        autoFocus
        required
        rules={{
          required: "El nombre es obligatorio",
          validate: (value: string) =>
            value.trim() !== "" || "El nombre es obligatorio",
        }}
        sx={filledTextFieldSx}
      />
    )}
  </EventCard>
);
