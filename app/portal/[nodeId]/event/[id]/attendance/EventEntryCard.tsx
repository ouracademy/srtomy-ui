"use client";

import { Paper, Stack, Typography } from "@mui/material";
import { CheckboxElement, useFormContext } from "react-hook-form-mui";
import type { EventDetailFormData } from "@/app/portal/[nodeId]/event/EventForm";
import { RegistrationModeField } from "@/app/portal/[nodeId]/event/RegistrationModeField";

// How a sub-event is entered, while the screen is edited: with the sign-up of
// its event, with one of its own, or without one. It is a field of the form of
// the screen, and only a sub-event has it.
export const EventEntryCard = ({
  parentTitle,
}: Readonly<{ parentTitle?: string }>) => {
  const { watch } = useFormContext<EventDetailFormData>();
  return (
    <Paper
      component="section"
      variant="outlined"
      aria-label="Inscripción"
      sx={{ p: 2.5, borderRadius: 4 }}
    >
      <Stack spacing={2}>
        <Typography variant="h6" component="h2" sx={{ fontWeight: 700 }}>
          Inscripción
        </Typography>
        <RegistrationModeField />
        {watch("registrationMode") === "OWN" && (
          <CheckboxElement
            name="requiresContainerRegistration"
            label={`Solo para quienes ya se inscribieron a «${parentTitle ?? "el evento"}»`}
          />
        )}
      </Stack>
    </Paper>
  );
};
