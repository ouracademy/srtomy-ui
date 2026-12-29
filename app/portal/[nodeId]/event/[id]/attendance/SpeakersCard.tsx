import { Avatar, Chip, Paper, Stack, Typography } from "@mui/material";
import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { EventSpeakersField } from "@/app/(components)/EventPlaceAndSpeakers";
import { initials } from "@/app/(components)/initials";

type SpeakersCardProps = Readonly<{
  nodeId: string;
  speakers: NonNullable<EventResponse["speakers"]>;
  // The screen is being edited: the speakers are a field of its form, which
  // also lets who has none add them.
  editing?: boolean;
}>;

// Who speaks at the event, first in the side column, one chip with the initials
// of each. It is not shown when nobody does, unless the screen is edited.
export const SpeakersCard = ({
  nodeId,
  speakers,
  editing = false,
}: SpeakersCardProps) => {
  if (speakers.length === 0 && !editing) return null;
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
        {editing ? (
          <EventSpeakersField nodeId={nodeId} />
        ) : (
          <Stack direction="row" useFlexGap sx={{ gap: 1, flexWrap: "wrap" }}>
            {speakers.map((speaker) => {
              const name = speaker.fullName ?? speaker.name ?? "";
              return (
                <Chip
                  key={speaker.id}
                  label={name}
                  avatar={<Avatar>{initials(name)}</Avatar>}
                />
              );
            })}
          </Stack>
        )}
      </Stack>
    </Paper>
  );
};
