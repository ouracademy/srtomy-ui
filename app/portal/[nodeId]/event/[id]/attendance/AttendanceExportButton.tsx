"use client";

import {
  getEventsByIdAttendance,
  getEventsByIdAttendanceSummary,
  getPeople,
} from "@/app/(api)/generated";
import { ExcelExportButton } from "@/app/(components)/ExcelExportButton";
import { allPages, exportFileName } from "@/app/(components)/excelExport";
import { xlsxFile } from "@/app/(components)/xlsx";
import { usePermissions } from "@/app/(hooks)/usePermissions";
import { useIsShownByPlanDialog } from "@/app/portal/useIsShownByPlanDialog";
import { attendanceRows } from "./attendanceExport";

type AttendanceExportButtonProps = Readonly<{
  nodeId: string;
  // The event or session whose attendance is on the screen.
  eventId: string;
  title: string;
  // The name searched in the list, so the file has the people it shows.
  search: string;
}>;

/**
 * «Exportar a Excel» of the attendance tab. Reads the list, the marks and the
 * totals again when asked, so the file has the attendance as it is at that
 * moment, every page of it.
 */
export const AttendanceExportButton = ({
  nodeId,
  eventId,
  title,
  search,
}: AttendanceExportButtonProps) => {
  const { can } = usePermissions(nodeId);
  const isShownByPlanDialog = useIsShownByPlanDialog();
  if (!can("members.read")) return null;

  return (
    <ExcelExportButton
      isExplained={isShownByPlanDialog}
      fileName={() => exportFileName("asistencia", title, new Date())}
      file={async () => {
        const [people, attendance, summary] = await Promise.all([
          allPages((page, size) =>
            getPeople({
              organizationId: nodeId,
              searchText: search,
              page,
              size,
            }),
          ),
          getEventsByIdAttendance(eventId),
          getEventsByIdAttendanceSummary(eventId),
        ]);
        return xlsxFile(
          "Asistencia",
          attendanceRows(people, attendance.marks ?? [], summary),
        );
      }}
    />
  );
};
