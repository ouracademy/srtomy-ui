"use client";

import UnfoldMoreIcon from "@mui/icons-material/UnfoldMore";
import { Box, ButtonBase } from "@mui/material";
import {
  nodeTypeLabels,
  type OrganizationNode,
} from "@/app/(components)/organizationTree";
import { useSoleLocation } from "./useSoleLocation";

type OrganizationSwitcherProps = Readonly<{
  // From the church to the current node; empty outside a node.
  path: OrganizationNode[];
  onClick: () => void;
  // The card on top of the dark side menu, or the title of the phone's bar.
  variant: "menu" | "bar";
}>;

const line = {
  display: "block",
  overflow: "hidden",
  whiteSpace: "nowrap",
  textOverflow: "ellipsis",
} as const;

// Says where the user is and opens the picker of churches, locations and groups.
export const OrganizationSwitcher = ({
  path,
  onClick,
  variant,
}: OrganizationSwitcherProps) => {
  const node = path.at(-1);
  const church = path[0];
  const onDark = variant === "menu";
  const { atSole } = useSoleLocation();
  // The only location of a church goes under the church's name.
  const sole = atSole(node?.id);
  const title = sole ? church?.name : node?.name;
  // A church has nothing above it, so its type goes under its name.
  let context =
    node === church ? nodeTypeLabels[node?.type ?? ""] : church?.name;
  if (sole) context = node?.name;

  return (
    <ButtonBase
      onClick={onClick}
      aria-haspopup="dialog"
      aria-label={
        path.length
          ? `Cambiar de iglesia, sede o grupo. Actual: ${path.map((each) => each.name).join(" / ")}`
          : "Seleccione iglesia o sede"
      }
      sx={{
        display: "flex",
        justifyContent: "flex-start",
        textAlign: "left",
        gap: 1.5,
        minHeight: 44,
        minWidth: 0,
        fontSize: 15,
        lineHeight: 1.5,
        borderRadius: "12px",
        ...(onDark
          ? {
              width: "100%",
              px: 1.5,
              py: 1.25,
              bgcolor: "night.raised",
              border: 1,
              borderColor: "night.line",
              color: "common.white",
              "&:hover": { borderColor: "night.soft" },
            }
          : { px: 0.5 }),
      }}
    >
      <Box component="span" sx={{ minWidth: 0, flex: onDark ? 1 : undefined }}>
        <Box component="span" sx={{ ...line, fontWeight: 600 }}>
          {title ?? "Seleccione iglesia o sede"}
        </Box>
        {onDark && context && (
          <Box
            component="span"
            sx={{ ...line, fontSize: 13, color: "night.soft" }}
          >
            {context}
          </Box>
        )}
      </Box>
      <UnfoldMoreIcon fontSize="small" />
    </ButtonBase>
  );
};
