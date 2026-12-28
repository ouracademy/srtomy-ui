"use client";

import { Box, Typography } from "@mui/material";
import type { DirectoryEntryResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";

// Names as a row of pills that wraps.
export const NameChips = ({
  names,
  label,
}: Readonly<{ names: string[]; label: string }>) => (
  <Box
    component="ul"
    aria-label={label}
    sx={{
      listStyle: "none",
      m: 0,
      p: 0,
      display: "flex",
      flexWrap: "wrap",
      gap: 1,
    }}
  >
    {names.map((name, index) => (
      <Typography
        component="li"
        variant="body2"
        key={`${name}-${index}`}
        sx={{
          px: 1.25,
          py: 0.5,
          borderRadius: "999px",
          bgcolor: "mist",
          fontWeight: 500,
          overflowWrap: "anywhere",
        }}
      >
        {name}
      </Typography>
    ))}
  </Box>
);

// The people of a node as the directory gives them: names only, and nothing
// at all when the node's visibility hides them from this user.
export const PeopleList = ({ entry }: { entry: DirectoryEntryResponse }) => {
  if (!entry.membersVisible) {
    return (
      <Typography sx={{ color: "text.secondary" }}>
        Quienes lideran este grupo decidieron que su lista de personas no sea
        visible para usted.
      </Typography>
    );
  }
  const members = entry.members ?? [];
  if (members.length === 0) {
    return (
      <Typography sx={{ color: "text.secondary" }}>
        Aún no hay personas.
      </Typography>
    );
  }
  return <NameChips names={members} label="Personas" />;
};
