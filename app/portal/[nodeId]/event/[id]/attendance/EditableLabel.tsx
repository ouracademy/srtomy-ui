import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import { Box } from "@mui/material";
import type { ReactNode } from "react";

// The label of a chip that opens a card to change what it shows: the text and a
// small pencil after it. The pencil is always there, a little faded, because a
// phone has no hover to reveal it; it does not change the name of the chip,
// which is only its text.
export const EditableLabel = ({ children }: { children: ReactNode }) => (
  <Box component="span" sx={{ display: "inline-flex", alignItems: "center" }}>
    {children}
    <EditOutlinedIcon
      aria-hidden
      sx={{
        ml: 0.75,
        fontSize: 16,
        opacity: 0.55,
        ".MuiChip-root:hover &, .MuiChip-root.Mui-focusVisible &": {
          opacity: 1,
        },
      }}
    />
  </Box>
);
