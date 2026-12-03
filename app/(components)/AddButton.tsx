import AddIcon from "@mui/icons-material/Add";
import { Button } from "@mui/material";
import Link from "next/link";
import type { ReactNode } from "react";

type AddButtonProps = Readonly<{ children: ReactNode }> &
  Readonly<
    // A link when adding opens another page, a button when it acts in place.
    { href: string; onClick?: never } | { onClick: () => void; href?: never }
  >;

// Blue background (#1976D2) and white icon and label (#FFFFFF): the theme's
// primary and its contrast text.
const sx = {
  // A string: a number in `sx` is multiplied by the theme's border radius.
  borderRadius: "999px",
  px: 2.5,
  width: { xs: "100%", sm: "auto" },
  bgcolor: "primary.main",
  color: "primary.contrastText",
};

// The main «Agregar …» action at the top right of a list or a calendar: a
// filled pill with a plus. Full width on a phone, so it is easy to reach.
export const AddButton = ({ children, href, onClick }: AddButtonProps) =>
  href === undefined ? (
    <Button
      variant="contained"
      startIcon={<AddIcon />}
      onClick={onClick}
      sx={sx}
    >
      {children}
    </Button>
  ) : (
    <Button
      variant="contained"
      component={Link}
      href={href}
      startIcon={<AddIcon />}
      sx={sx}
    >
      {children}
    </Button>
  );
