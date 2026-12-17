"use client";

import { Box, Popover, Stack, Typography } from "@mui/material";
import type { ReactNode } from "react";
import { FormContainer, type UseFormReturn } from "react-hook-form-mui";
import type { EventDetailFormData } from "@/app/portal/[nodeId]/event/EventForm";
import { SaveButton } from "@/app/(components)/SaveButton";
import { type EventChange } from "./eventChange";
import { useEventEdit, type EventEditTarget } from "./useEventEdit";

export type EventCardPlace = EventEditTarget &
  Readonly<{
    // The chip of the header, which the card hangs from.
    anchor: HTMLElement;
  }>;

type EventCardProps = EventCardPlace &
  Readonly<{
    // What the card is for, as the screen reader names it.
    label: string;
    // Said when the event belongs to a series, before saving asks which of its
    // events the change reaches.
    seriesNote: string;
    // Whether the change is one this card is for. Anything else only closes it.
    isForThisCard: (change: EventChange) => boolean;
    // Refuses to save, saying why, when the values cannot be saved yet.
    canSave?: (
      values: EventDetailFormData,
      form: UseFormReturn<EventDetailFormData>,
      change: EventChange,
    ) => boolean;
    // What goes at the left of the save button (an action that only changes
    // the fields, such as clearing one).
    footer?: (form: UseFormReturn<EventDetailFormData>) => ReactNode;
    // The fields, which read the form to follow each other.
    children: (form: UseFormReturn<EventDetailFormData>) => ReactNode;
  }>;

// A small card hanging from a chip of the event header to change part of the
// event without opening the whole form: the fields it is given, a save button
// and, for a series, the question of which of its events the change reaches.
export const EventCard = ({
  nodeId,
  eventId,
  event,
  anchor,
  close,
  saved,
  label,
  seriesNote,
  isForThisCard,
  canSave,
  footer,
  children,
}: EventCardProps) => {
  const { form, repeats, submit, confirmation } = useEventEdit({
    nodeId,
    eventId,
    event,
    close,
    saved,
    isForThisPart: isForThisCard,
    canSave,
  });

  return (
    <>
      <Popover
        open
        anchorEl={anchor}
        onClose={close}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
        slotProps={{
          paper: {
            role: "dialog",
            "aria-label": label,
            sx: { width: 340, maxWidth: "calc(100% - 32px)", borderRadius: 4 },
          },
        }}
        sx={{ mt: 1 }}
      >
        <FormContainer formContext={form} onSuccess={submit}>
          <Stack spacing={1.5} sx={{ p: 2 }}>
            {children(form)}
            {repeats && (
              <Typography variant="caption" sx={{ color: "text.secondary" }}>
                {seriesNote}
              </Typography>
            )}
            {footer ? (
              <Stack
                direction="row"
                spacing={1}
                sx={{ alignItems: "center", justifyContent: "flex-end" }}
              >
                <Box sx={{ mr: "auto" }}>{footer(form)}</Box>
                <SaveButton
                  name="Guardar"
                  loading={form.formState.isSubmitting}
                />
              </Stack>
            ) : (
              <SaveButton
                name="Guardar"
                loading={form.formState.isSubmitting}
              />
            )}
          </Stack>
        </FormContainer>
      </Popover>
      {confirmation}
    </>
  );
};
