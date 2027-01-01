"use client";

import { Box, CssBaseline } from "@mui/material";
import { usePathname } from "next/navigation";
import * as React from "react";
import { useGetMeOrganizations } from "@/app/(api)/generated";
import { isChurch, pathTo, withIds } from "@/app/(components)/organizationTree";
import { usePermissions } from "../(hooks)/usePermissions";
import { BottomBar } from "./BottomBar";
import { activeItem, sectionLabel } from "./menuSections";
import { OrganizationPicker } from "./OrganizationPicker";
import type { PortalMenuItem } from "./PortalMenu";
import { mySpaceItem, SideMenu } from "./SideMenu";
import { TopBar } from "./TopBar";
import { useSoleLocation } from "./useSoleLocation";

// The frame of the portal: side menu (bottom bar on a phone), top bar and page
// content. `items` are the sections of the current node; `aside` is what the
// side menu says on a screen that has none.
export default function MenuDrawer({
  children,
  items = [],
  aside,
  nodeId,
}: React.PropsWithChildren<{
  items?: readonly PortalMenuItem[];
  aside?: React.ReactNode;
  nodeId?: string;
}>) {
  const [openPicker, setOpenPicker] = React.useState(false);
  const pathname = usePathname() ?? "";

  const { data } = useGetMeOrganizations();
  const nodes = withIds(data);
  const path = nodeId ? pathTo(nodes, nodeId) : [];
  const { soleOf, atSole } = useSoleLocation();
  // Outside a node, someone with one church of a single location is already
  // there: the switcher and the picker say so.
  const churches = nodes.filter((node) => node.type === "CHURCH");
  const only = churches.length === 1 ? soleOf(churches[0]?.id) : undefined;
  const switcherPath =
    !nodeId && only?.location.accessible ? [only.church, only.location] : path;
  // The plan is the church's: from its only location it is offered to who can
  // manage it there.
  const sole = atSole(nodeId);
  const { can } = usePermissions(sole ? nodeId : undefined);
  const offersPlan =
    nodeId && (isChurch(nodes, nodeId) || (sole && can("billing.manage")));
  const activeHref = activeItem([...items, mySpaceItem], pathname)?.href;
  const openSwitcher = () => setOpenPicker(true);

  return (
    <Box sx={{ display: "flex", minHeight: "100dvh" }}>
      <CssBaseline />
      <SideMenu
        path={switcherPath}
        items={items}
        activeHref={activeHref}
        onSwitch={openSwitcher}
        aside={aside}
      />
      <Box
        sx={{
          flex: 1,
          minWidth: 0,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <TopBar
          path={path}
          switcherPath={switcherPath}
          section={sectionLabel(items, pathname)}
          onSwitch={openSwitcher}
          nodeId={nodeId}
          billingChurchId={offersPlan ? nodeId : undefined}
        />
        <Box
          component="main"
          sx={{
            flex: 1,
            px: { xs: 2, md: 4 },
            pt: { xs: 2.5, md: 4 },
            pb: "calc(var(--bottom-bar, 0px) + 40px)",
          }}
        >
          {/* The one width and margin of every screen: pages do not set theirs. */}
          <Box sx={{ maxWidth: 1080, mx: "auto" }}>
            {children}
            {aside && (
              <Box
                sx={{
                  display: { xs: "block", md: "none" },
                  color: "text.secondary",
                  mt: 4,
                }}
              >
                {aside}
              </Box>
            )}
          </Box>
        </Box>
      </Box>
      {items.length > 0 && <BottomBar items={items} activeHref={activeHref} />}
      <OrganizationPicker
        open={openPicker}
        onClose={() => setOpenPicker(false)}
        nodes={nodes}
        currentId={switcherPath.at(-1)?.id}
      />
    </Box>
  );
}
