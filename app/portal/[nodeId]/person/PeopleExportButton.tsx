"use client";

import { getPeople, useGetOrganizationsById } from "@/app/(api)/generated";
import { ExcelExportButton } from "@/app/(components)/ExcelExportButton";
import { allPages, exportFileName } from "@/app/(components)/excelExport";
import { xlsxFile } from "@/app/(components)/xlsx";
import type { MemberState } from "@/app/(components)/memberState";
import { usePermissions } from "@/app/(hooks)/usePermissions";
import { useIsShownByPlanDialog } from "@/app/portal/useIsShownByPlanDialog";
import { peopleRows } from "./peopleExport";

type PeopleExportButtonProps = Readonly<{
  nodeId: string;
  // The filters of the screen, so the file has the people it shows.
  searchText: string;
  memberState: MemberState | undefined;
}>;

/** «Exportar a Excel» of the people screen: the whole filtered list, every page of it. */
export const PeopleExportButton = ({
  nodeId,
  searchText,
  memberState,
}: PeopleExportButtonProps) => {
  const { can } = usePermissions(nodeId);
  const isShownByPlanDialog = useIsShownByPlanDialog();
  const { data: node } = useGetOrganizationsById(nodeId);
  if (!can("members.read")) return null;

  return (
    <ExcelExportButton
      isExplained={isShownByPlanDialog}
      fileName={() => exportFileName("personas", node?.name ?? "", new Date())}
      file={async () => {
        const people = await allPages((page, size) =>
          getPeople({
            organizationId: nodeId,
            searchText,
            memberState,
            page,
            size,
          }),
        );
        return xlsxFile("Personas", peopleRows(people));
      }}
    />
  );
};
