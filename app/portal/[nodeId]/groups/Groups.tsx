"use client";

import { Box, Stack, Typography } from "@mui/material";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import React from "react";
import { useDebounce } from "use-debounce";
import {
  deleteOrganizationsById,
  useGetOrganizationsByIdChilds,
} from "@/app/(api)/generated";
import { AddButton } from "@/app/(components)/AddButton";
import { DialogDeleteConfirmation } from "@/app/(components)/DialogDeleteConfirmation";
import Loading from "@/app/(components)/Loading";
import { ResourceError } from "@/app/(components)/ResourceError";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { apiErrorMessage } from "@/app/(components)/apiErrorMessage";
import { DEBOUNCE_WAIT_MS } from "@/app/(components)/helpers/debouncing";
import { searchQueryFor } from "@/app/(components)/searchQuery";
import { childrenLabels } from "@/app/(components)/childrenLabels";
import { EmptyState } from "@/app/(components)/EmptyState";
import { PageHeader } from "@/app/(components)/PageHeader";
import { SearchField } from "@/app/(components)/SearchField";
import { SegmentedFilter } from "@/app/(components)/SegmentedFilter";
import { filterByName } from "./filterByName";
import { GroupRow, type GroupToDelete } from "./GroupRow";
import { useHeadcounts } from "./useHeadcounts";

type GroupsProps = {
  nodeId: string;
  // A church lists its locations; any other node its groups and ministries.
  isChurch?: boolean;
  // Inside a group or ministry they are simply "grupos".
  insideGroup?: boolean;
  canCreate?: boolean;
  canDelete?: boolean;
  // How many people each has; only for who can see people.
  canCountPeople?: boolean;
};

type TypeFilter = "" | "GROUP" | "MINISTRY";

const typeFilters: { value: TypeFilter; label: string }[] = [
  { value: "", label: "Todos" },
  { value: "GROUP", label: "Grupos" },
  { value: "MINISTRY", label: "Ministerios" },
];

// Children of a node. Opening a child makes it the current node, so groups
// and ministries can nest as deep as the church needs.
export function Groups({
  nodeId,
  isChurch = false,
  insideGroup = false,
  canCreate = false,
  canDelete = false,
  canCountPeople = false,
}: GroupsProps) {
  const [groupToDelete, setGroupToDelete] =
    React.useState<GroupToDelete | null>(null);
  const [typeFilter, setTypeFilter] = React.useState<TypeFilter>("");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  // The search lives in the URL (`?search=`) so it can be copied and shared;
  // the box keeps the text being typed and the URL follows after a pause.
  const [search, setSearch] = React.useState(searchParams.get("search") ?? "");
  const [searchDebounced] = useDebounce(search, DEBOUNCE_WAIT_MS);

  React.useEffect(() => {
    const query = searchQueryFor(searchParams.toString(), searchDebounced);
    if (query !== null) {
      router.replace(query ? `${pathname}?${query}` : pathname);
    }
  }, [searchDebounced, pathname, router, searchParams]);

  const {
    data: groups,
    error,
    isLoading,
    mutate,
  } = useGetOrganizationsByIdChilds(nodeId);
  const alert = React.useContext(SnackbarContext);
  const headcounts = useHeadcounts(
    (groups ?? []).flatMap((group) => (group.id ? [group.id] : [])),
    canCountPeople,
  );
  const labels = childrenLabels(isChurch, insideGroup);
  // Groups and ministries come mixed only in a sede.
  const canFilterByType = !isChurch && !insideGroup;

  const deleteGroup = async () => {
    if (!groupToDelete) return;
    try {
      await deleteOrganizationsById(groupToDelete.id);
    } catch (error_) {
      alert.showMessage(
        apiErrorMessage(error_, "No se pudo eliminar. Intenta de nuevo."),
      );
      setGroupToDelete(null);
      return;
    }
    setGroupToDelete(null);
    alert.showMessage("Eliminado exitosamente");
    mutate();
  };

  if (isLoading && !groups) return <Loading />;
  if (!groups) return <ResourceError error={error} onRetry={() => mutate()} />;

  const matching = filterByName(groups, searchDebounced);
  const countOf = (type: TypeFilter) =>
    type
      ? matching.filter((group) => group.type === type).length
      : matching.length;
  const rows = typeFilter
    ? matching.filter((group) => group.type === typeFilter)
    : matching;
  const filtered = Boolean(searchDebounced.trim() || typeFilter);

  const emptyCreateHint = canCreate
    ? "Agregue el primero con el botón de arriba."
    : "Todavía no se ha agregado ninguno.";
  const emptyDescription = filtered
    ? "Pruebe con otro nombre o quite el filtro de tipo."
    : emptyCreateHint;

  return (
    <Box>
      <PageHeader
        title={labels.title}
        subtitle={labels.subtitle}
        actions={
          canCreate && (
            <AddButton
              href={`/portal/${nodeId}/location/${isChurch ? "new" : "groups/create"}`}
            >
              {labels.create}
            </AddButton>
          )
        }
      />

      <Stack
        direction="row"
        sx={{ flexWrap: "wrap", alignItems: "center", gap: 1.5, mb: 3 }}
      >
        <SearchField
          label="Buscar por nombre"
          value={search}
          onChange={setSearch}
          sx={{ flex: "1 1 280px" }}
        />
        {canFilterByType && (
          <SegmentedFilter
            label="Filtrar por tipo"
            value={typeFilter}
            options={typeFilters.map(({ value, label }) => ({
              value,
              label: `${label} ${countOf(value)}`,
            }))}
            onChange={setTypeFilter}
          />
        )}
      </Stack>

      {rows.length === 0 ? (
        <EmptyState
          title={filtered ? "No encontramos ninguno" : "Aún no hay nada aquí"}
          description={emptyDescription}
        />
      ) : (
        <>
          <Box
            component="ul"
            aria-label={labels.title}
            sx={{
              listStyle: "none",
              m: 0,
              p: 0,
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fill, minmax(min(260px, 100%), 1fr))",
              gap: 2.5,
            }}
          >
            {rows.map((group) => (
              <GroupRow
                key={group.id}
                group={group}
                people={headcounts?.get(group.id ?? "")}
                canDelete={canDelete && !isChurch}
                onDelete={setGroupToDelete}
              />
            ))}
          </Box>
          <Typography variant="body2" sx={{ color: "text.secondary", mt: 2 }}>
            Mostrando {rows.length} de {groups.length}
          </Typography>
        </>
      )}
      <DialogDeleteConfirmation
        open={groupToDelete !== null}
        close={() => setGroupToDelete(null)}
        onDelete={deleteGroup}
        title={`¿Eliminar ${groupToDelete?.name ?? ""}?`}
        message="Esta acción no se puede deshacer."
      />
    </Box>
  );
}
