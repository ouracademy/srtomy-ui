"use client";

import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import { Box, Breadcrumbs, Typography } from "@mui/material";
import type { OrganizationNode } from "@/app/(components)/organizationTree";
import { AssistantTrigger } from "./assistant/AssistantProvider";
import { EventsBell } from "./EventsBell";
import { useFlag } from "./flags/FlagsProvider";
import { NotificationsBell } from "./NotificationsBell";
import { OrganizationSwitcher } from "./OrganizationSwitcher";
import { UserMenu } from "./UserMenu";
import { useSoleLocation } from "./useSoleLocation";

type TopBarProps = Readonly<{
  path: OrganizationNode[];
  // What the phone's switcher shows, when it is not the path itself.
  switcherPath?: OrganizationNode[];
  section?: string;
  onSwitch: () => void;
  nodeId?: string;
  billingChurchId?: string;
}>;

// The breadcrumb on a wide screen, the switcher on a phone; then the actions.
export const TopBar = ({
  path,
  switcherPath = path,
  section,
  onSwitch,
  nodeId,
  billingChurchId,
}: TopBarProps) => {
  const { atSole } = useSoleLocation();
  const notificationsOn = useFlag("release_notifications");
  const crumbs = [
    // The only location of a church is left out: the church stands for both.
    ...path.filter((node) => !atSole(node.id)).map((node) => node.name ?? ""),
    ...(section ? [section] : []),
  ];

  return (
    <Box
      component="header"
      sx={{
        position: "sticky",
        top: 0,
        zIndex: "appBar",
        display: "flex",
        alignItems: "center",
        gap: 1,
        height: { xs: 56, md: 60 },
        flexShrink: 0,
        pl: { xs: 1.5, md: 4 },
        pr: { xs: 1, md: 4 },
        bgcolor: "background.default",
        borderBottom: 1,
        borderColor: "divider",
      }}
    >
      <Box sx={{ flex: 1, minWidth: 0, display: { xs: "flex", md: "none" } }}>
        <OrganizationSwitcher
          path={switcherPath}
          onClick={onSwitch}
          variant="bar"
        />
      </Box>
      <Box sx={{ flex: 1, minWidth: 0, display: { xs: "none", md: "block" } }}>
        {crumbs.length > 0 && (
          <Breadcrumbs
            aria-label="Ruta"
            separator={<NavigateNextIcon fontSize="small" />}
            sx={{ fontSize: 14 }}
          >
            {crumbs.map((crumb, index) => {
              const last = index === crumbs.length - 1;
              return (
                <Typography
                  // Two nodes of a path may share their name.
                  key={`${index}-${crumb}`}
                  variant="body2"
                  aria-current={last ? "page" : undefined}
                  sx={{
                    color: last ? "text.primary" : "text.secondary",
                    fontWeight: last ? 500 : 400,
                  }}
                >
                  {crumb}
                </Typography>
              );
            })}
          </Breadcrumbs>
        )}
      </Box>
      <AssistantTrigger />
      {notificationsOn ? <NotificationsBell /> : <EventsBell />}
      <UserMenu nodeId={nodeId} billingChurchId={billingChurchId} />
    </Box>
  );
};
