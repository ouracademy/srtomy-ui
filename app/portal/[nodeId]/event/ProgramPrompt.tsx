"use client";

import AddIcon from "@mui/icons-material/Add";
import { useGetEvents } from "@/app/(api)/generated";
import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { Alert, Button, Stack } from "@mui/material";
import { programCandidates } from "./programCandidates";
import { usePermissions } from "@/app/(hooks)/usePermissions";
import { useSoleLocation } from "@/app/portal/useSoleLocation";

type ProgramPromptProps = Readonly<{
  nodeId: string;
  picked: { start: Date; end: Date };
  // The user wants the new session in the program of this event.
  onChoose: (event: EventResponse) => void;
}>;

// Shown over the form of a new event when the hours picked on the calendar fall
// inside a congress or an event with a program: offers to add the session to it
// instead of creating a loose event.
export const ProgramPrompt = ({
  nodeId,
  picked,
  onChoose,
}: ProgramPromptProps) => {
  const { data } = useGetEvents({
    organizationId: nodeId,
    start: picked.start,
    end: picked.end,
  });
  // The only location of a church also lists the church's events: adding to
  // their program takes the permission on the church.
  const sole = useSoleLocation().soleOf(nodeId);
  const churchId = sole?.location.id === nodeId ? sole.church.id : undefined;
  const { can: canInChurch } = usePermissions(churchId);
  const candidates = programCandidates(data ?? [], picked).filter(
    (candidate) =>
      !churchId ||
      candidate.organization?.id !== churchId ||
      canInChurch("events.write"),
  );
  if (candidates.length === 0) return null;

  return (
    <Alert severity="info" sx={{ mx: 4, mt: 4 }}>
      <Stack spacing={1}>
        <span>Esta hora cae dentro de un evento con programa.</span>
        {candidates.map((candidate) => (
          <Button
            key={candidate.id}
            size="small"
            variant="outlined"
            startIcon={<AddIcon />}
            onClick={() => onChoose(candidate)}
          >
            Agregar al programa de «{candidate.title}»
          </Button>
        ))}
      </Stack>
    </Alert>
  );
};
