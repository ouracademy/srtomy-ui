import type React from "react";
import { Avatar, Chip, Paper, Stack, Typography } from "@mui/material";
import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { initials } from "@/app/(components)/initials";
import { EditableLabel } from "./EditableLabel";

type SpeakersCardProps = Readonly<{
  speakers: NonNullable<EventResponse["speakers"]>;
  // Given to whoever may change the speakers: each chip opens the card to
  // change them, hanging from it.
  onEdit?: (chip: HTMLElement) => void;
}>;

// Who speaks at the event, first in the side column, one chip with the initials
// of each. It is not shown when nobody does.
export const SpeakersCard = ({ speakers, onEdit }: SpeakersCardProps) => {
  if (speakers.length === 0) return null;
  return (
    <Paper
      variant="outlined"
      component="section"
      aria-label="Ponentes"
      sx={{ p: 2.5, borderRadius: 4 }}
    >
      <Stack spacing={1.5}>
        <Typography variant="h6" component="h2" sx={{ fontWeight: 700 }}>
          Ponentes
        </Typography>
        <Stack direction="row" useFlexGap sx={{ gap: 1, flexWrap: "wrap" }}>
          {speakers.map((speaker) => {
            const name = speaker.fullName ?? speaker.name ?? "";
            return (
              <Chip
                key={speaker.id}
                label={onEdit ? <EditableLabel>{name}</EditableLabel> : name}
                avatar={<Avatar>{initials(name)}</Avatar>}
                {...(onEdit
                  ? {
                      onClick: (click: React.MouseEvent<HTMLElement>) =>
                        onEdit(click.currentTarget),
                    }
                  : {})}
              />
            );
          })}
        </Stack>
      </Stack>
    </Paper>
  );
};
