"use client";

import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import { Box, Button } from "@mui/material";
import { usePathname } from "next/navigation";
import * as React from "react";
import { useGetOrganizationsById } from "@/app/(api)/generated";
import { usePermissions } from "@/app/(hooks)/usePermissions";
import { AssistantPanel } from "./AssistantPanel";
import { browserTimeZone, screenContextFrom } from "./screenContext";
import { suggestionsFor } from "./suggestions";
import { useAssistant } from "./useAssistant";

// Opens the panel; null where there is no assistant to open.
const OpenAssistant = React.createContext<(() => void) | null>(null);

// The top bar's button that opens the assistant on every screen of a node.
export const AssistantTrigger = () => {
  const open = React.useContext(OpenAssistant);
  if (!open) return null;

  return (
    <Button
      variant="outlined"
      color="inherit"
      aria-label="Abrir asistente"
      aria-haspopup="dialog"
      onClick={open}
      startIcon={<AutoAwesomeIcon />}
      sx={{
        flexShrink: 0,
        minWidth: 44,
        // On a phone only the icon fits, without a frame around it.
        borderColor: { xs: "transparent", md: "lineStrong" },
        px: { xs: 1, md: 2 },
        "& .MuiButton-startIcon": { mx: { xs: 0, md: undefined } },
        "& .MuiButton-startIcon:not(:only-child)": {
          mr: { xs: 0, md: 1 },
        },
      }}
    >
      <Box component="span" sx={{ display: { xs: "none", md: "inline" } }}>
        Asistente
      </Box>
    </Button>
  );
};

// Holds the assistant above every screen of the portal (PortalProviders), so
// the conversation survives navigating between them.
export const AssistantProvider = ({
  children,
}: Readonly<{ children: React.ReactNode }>) => {
  const pathname = usePathname();
  const context = React.useMemo(
    () => screenContextFrom(pathname, browserTimeZone()),
    [pathname],
  );
  const nodeId = context?.nodeId;

  const assistant = useAssistant(context);
  // The same requests the node's menu makes, so SWR answers from its cache.
  const { data: node } = useGetOrganizationsById(nodeId ?? "", {
    swr: { enabled: Boolean(nodeId) },
  });
  const { can } = usePermissions(nodeId);
  const [open, setOpen] = React.useState(false);
  const openPanel = React.useCallback(() => setOpen(true), []);

  return (
    // Outside a node there is nothing to ask about yet (the agent needs one).
    <OpenAssistant.Provider value={context ? openPanel : null}>
      {children}
      {context && (
        <AssistantPanel
          open={open}
          onClose={() => setOpen(false)}
          assistant={assistant}
          nodeName={node?.name}
          suggestions={suggestionsFor(context, can)}
        />
      )}
    </OpenAssistant.Provider>
  );
};
