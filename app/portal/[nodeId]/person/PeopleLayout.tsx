"use client";
import { Box } from "@mui/material";
import React, { useState, useEffect } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useDebounce } from "use-debounce";
import { AddButton } from "@/app/(components)/AddButton";
import { PageHeader } from "@/app/(components)/PageHeader";
import { SearchField } from "@/app/(components)/SearchField";
import { SegmentedFilter } from "@/app/(components)/SegmentedFilter";
import { DEBOUNCE_WAIT_MS } from "@/app/(components)/helpers/debouncing";
import {
  memberStateFromParam,
  memberStates,
} from "@/app/(components)/memberState";
import { queryWith, searchQueryFor } from "@/app/(components)/searchQuery";
import { PeopleExportButton } from "./PeopleExportButton";

// The URL parameter that holds the state filter.
export const STATE_PARAM = "estado";

const statePlurals = {
  VISITOR: "Visitantes",
  MEMBERSHIP_IN_PROGRESS: "Asistentes",
  MEMBER: "Miembros",
} as const;

export function PeopleLayout({
  children,
  nodeId,
}: Readonly<{
  children: React.ReactNode;
  nodeId: string;
}>) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [searchText, setSearchText] = useState(
    searchParams.get("search") || "",
  );
  const [searchTextDebounced] = useDebounce(searchText, DEBOUNCE_WAIT_MS);

  useEffect(() => {
    const query = searchQueryFor(searchParams.toString(), searchTextDebounced);
    if (query !== null) {
      router.replace(`${pathname}?${query}`);
    }
  }, [searchTextDebounced, pathname, router, searchParams]);

  const state = memberStateFromParam(searchParams.get(STATE_PARAM));
  const chooseState = (value: string) => {
    const query = queryWith(searchParams.toString(), STATE_PARAM, value);
    if (query !== null) router.replace(`${pathname}?${query}`);
  };

  return (
    <>
      <PageHeader
        title="Personas"
        subtitle="Quienes visitan, asisten y son miembros."
        actions={
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              // The export is a shared icon button: framed like a button here.
              "& .MuiIconButton-root": {
                width: 44,
                height: 44,
                border: 1,
                borderColor: "lineStrong",
                borderRadius: "10px",
              },
            }}
          >
            <PeopleExportButton
              nodeId={nodeId}
              searchText={searchParams.get("search") || ""}
              memberState={state}
            />
            <AddButton href={`/portal/${nodeId}/person/create`}>
              Agregar persona
            </AddButton>
          </Box>
        }
      />
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 1.5,
          mb: 3.5,
        }}
      >
        <SearchField
          label="Buscar personas"
          placeholder="Buscar por nombre"
          value={searchText}
          onChange={setSearchText}
          sx={{ flex: "1 1 280px", width: "auto" }}
        />
        <SegmentedFilter
          label="Filtrar por estado"
          value={state ?? ""}
          options={[
            { value: "", label: "Todos" },
            ...memberStates.map((value) => ({
              value,
              label: statePlurals[value],
            })),
          ]}
          onChange={chooseState}
        />
      </Box>
      {children}
    </>
  );
}
