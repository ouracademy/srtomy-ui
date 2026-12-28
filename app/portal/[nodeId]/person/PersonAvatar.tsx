import { Avatar } from "@mui/material";
import type { PersonResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { palette } from "@/app/src/palette";

// The category colors of the theme, all dark enough for white text.
const tones = [
  palette.catTeal,
  palette.catIndigo,
  palette.catPlum,
  palette.catRust,
  palette.catSlate,
  palette.catBronze,
];

const firstLetter = (text: string | undefined) =>
  text?.trim().charAt(0).toUpperCase() ?? "";

// Two letters: first name and last name. Falls back to the first two words of
// the full name, and to "?" when the person has no name at all.
export const personInitials = (person: PersonResponse): string => {
  const fromParts =
    firstLetter(person.firstName) + firstLetter(person.lastName);
  if (fromParts.length === 2) return fromParts;
  const words = (person.fullName ?? "").trim().split(/\s+/).filter(Boolean);
  const fromWords = words
    .slice(0, 2)
    .map((word) => firstLetter(word))
    .join("");
  return fromParts || fromWords || "?";
};

// The same person always gets the same color.
export const toneFor = (key: string): string => {
  let hash = 0;
  for (const char of key) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return tones[hash % tones.length] ?? palette.catTeal;
};

// The photo of a person is not in the API yet: their initials stand in for it.
// The signed-in user gets the ink of their avatar in the top bar (UserMenu), so
// they look the same in both places.
export const PersonAvatar = ({
  person,
  isYou = false,
}: Readonly<{ person: PersonResponse; isYou?: boolean }>) => (
  <Avatar
    aria-hidden
    sx={{
      width: 40,
      height: 40,
      fontSize: 14,
      fontWeight: 600,
      color: "primary.contrastText",
      bgcolor: isYou
        ? "primary.main"
        : toneFor(person.id ?? person.fullName ?? ""),
    }}
  >
    {personInitials(person)}
  </Avatar>
);
