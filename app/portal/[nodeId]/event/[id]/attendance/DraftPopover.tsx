"use client";

import { Button, Popover, Stack } from "@mui/material";
import type { ReactNode } from "react";

export type DraftPopoverPlace = Readonly<{
  // The chip of the header, which the card hangs from.
  anchor: HTMLElement;
  close: () => void;
}>;

type DraftPopoverProps = DraftPopoverPlace &
  Readonly<{
    // What the card is for, as the screen reader names it.
    label: string;
    // Called by «Aceptar» instead of closing, when the fields must be right
    // first. It closes the card itself.
    onAccept?: () => void;
    children: ReactNode;
  }>;

// A small card hanging from a chip of the header to change part of the form of
// the event while it is edited. It does not save: «Aceptar» only closes it, and
// what was changed waits in the form until the whole event is saved.
export const DraftPopover = ({
  anchor,
  close,
  label,
  onAccept,
  children,
}: DraftPopoverProps) => (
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
    <Stack spacing={1.5} sx={{ p: 2 }}>
      {children}
      <Button variant="contained" onClick={onAccept ?? close}>
        Aceptar
      </Button>
    </Stack>
  </Popover>
);
