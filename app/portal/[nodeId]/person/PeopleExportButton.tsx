"use client";

import { getPeople, useGetOrganizationsById } from "@/app/(api)/generated";
import { ExcelExportButton } from "@/app/(components)/ExcelExportButton";
import { allPages, exportFileName } from "@/app/(components)/excelExport";
import { xlsxFile } from "@/app/(components)/xlsx";
import type { MemberState } from "@/app/(components)/memberState";
import { usePermissions } from "@/app/(hooks)/usePermissions";
import { FlagGate } from "@/app/portal/flags/FlagGate";
import { peopleRows } from "./peopleExport";

type PeopleExportButtonProps = Readonly<{
  nodeId: string;
  // The filters of the screen, so the file has the people it shows.
  searchText: string;
  memberState: MemberState | undefined;
}>;

/** «Exportar a Excel» of the people screen, behind `release_excel_export`. */
export const PeopleExportButton = (props: PeopleExportButtonProps) => (
  <FlagGate flag="release_excel_export">
    <PeopleExport {...props} />
  </FlagGate>
);

// The whole filtered list, every page of it.
const PeopleExport = ({
  nodeId,
  searchText,
  memberState,
}: PeopleExportButtonProps) => {
  const { can } = usePermissions(nodeId);
  const { data: node } = useGetOrganizationsById(nodeId);
  if (!can("members.read")) return null;

  return (
    <ExcelExportButton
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
