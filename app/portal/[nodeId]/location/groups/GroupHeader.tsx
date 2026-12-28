"use client";

import ScheduleOutlined from "@mui/icons-material/ScheduleOutlined";
import { Chip } from "@mui/material";
import type { ReactNode } from "react";
import { useWatch } from "react-hook-form-mui";
import { PageHeader } from "@/app/(components)/PageHeader";

// Who is being edited: its name as typed and its schedule. Must be inside the
// form, it reads the values from it.
export const GroupHeader = ({ actions }: Readonly<{ actions?: ReactNode }>) => {
  const [name = "", type = "GROUP", schedule = ""] = useWatch({
    name: ["name", "type", "schedule"],
  });
  const trimmedSchedule = schedule.trim();
  const fallbackTitle =
    type === "MINISTRY" ? "Nuevo ministerio" : "Nuevo grupo";

  return (
    <PageHeader
      title={name.trim() || fallbackTitle}
      subtitle={
        <>
          Datos generales del grupo o ministerio
          {trimmedSchedule && (
            <Chip
              component="span"
              variant="outlined"
              size="small"
              icon={<ScheduleOutlined />}
              label={trimmedSchedule}
              sx={{ ml: 1 }}
            />
          )}
        </>
      }
      actions={actions}
    />
  );
};
