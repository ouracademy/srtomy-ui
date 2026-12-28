"use client";

import CalendarTodayOutlinedIcon from "@mui/icons-material/CalendarTodayOutlined";
import { Box, Typography } from "@mui/material";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import type { SharedWithMeResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { EmptyState } from "@/app/(components)/EmptyState";
import { IconTile, ListCard, ListRow } from "@/app/(components)/ListCard";
import {
  sharedEventPath,
  shareRoleLabels,
} from "@/app/(components)/eventSharing";

// Events and courses other people shared with the signed-in user; each opens
// at its shared page.
export const SharedWithMe = ({
  events,
  showEmpty = false,
  description,
}: Readonly<{
  events: SharedWithMeResponse[];
  // What the section is, in plain words, under its title.
  description?: string;
  // "Mi espacio" always shows the section; the portal home only when needed.
  showEmpty?: boolean;
}>) => {
  if (events.length === 0 && !showEmpty) return null;
  return (
    // On the portal home it sits on top of the form, which needs the air.
    <Box component="section" sx={{ mb: showEmpty ? 0 : 3 }}>
      <Box sx={{ mb: 1.5 }}>
        <Typography variant="h6" component="h2">
          Compartidos contigo
        </Typography>
        {description && (
          <Typography variant="body2" sx={{ color: "text.secondary", mt: 0.5 }}>
            {description}
          </Typography>
        )}
      </Box>
      {events.length === 0 ? (
        <EmptyState title="Nadie ha compartido eventos ni cursos contigo todavía." />
      ) : (
        <ListCard label="Compartidos contigo">
          {events.map((event) => (
            <ListRow
              key={event.slug}
              href={sharedEventPath(event.slug ?? "")}
              leading={
                <IconTile>
                  <CalendarTodayOutlinedIcon />
                </IconTile>
              }
              primary={event.title}
              secondary={[
                event.isACourse ? "Curso" : "Evento",
                event.organizationName,
                event.start
                  ? format(event.start, "d 'de' MMMM yyyy", { locale: es })
                  : undefined,
                shareRoleLabels[event.role ?? "VIEWER"],
              ]
                .filter(Boolean)
                .join(" · ")}
            />
          ))}
        </ListCard>
      )}
    </Box>
  );
};
