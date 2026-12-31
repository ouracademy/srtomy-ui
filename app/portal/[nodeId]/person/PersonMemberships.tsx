"use client";

import { useRouter } from "next/navigation";
import React from "react";
import {
  Autocomplete,
  Box,
  Button,
  MenuItem,
  Select,
  TextField,
  Typography,
} from "@mui/material";
import {
  putPeopleByIdMembershipsByOrganizationId,
  useGetMeOrganizations,
  useGetPeopleByIdMemberships,
} from "@/app/(api)/generated";
import type {
  MembershipResponse,
  OrganizationResponseType,
} from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { FormSection } from "@/app/(components)/FormSection";
import { IconTile, ListCard } from "@/app/(components)/ListCard";
import Loading from "@/app/(components)/Loading";
import { StatusTag } from "@/app/(components)/StatusTag";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { apiErrorMessage } from "@/app/(components)/apiErrorMessage";
import {
  isMemberState,
  memberStateLabels,
  memberStates,
  type MemberState,
} from "@/app/(components)/memberState";
import { nodeTypeLabels, withIds } from "@/app/(components)/organizationTree";
import { AddToNodeDialog } from "./AddToNodeDialog";
import { DeletePersonDialog } from "./DeletePersonDialog";
import { MemberStateTag } from "./MemberStateTag";
import { addableNodes } from "./addableNodes";
import { membershipBody } from "./membership";
import { usePermissions } from "@/app/(hooks)/usePermissions";
import { useSoleLocation } from "@/app/portal/useSoleLocation";
import { placeIconFor } from "@/app/(components)/placeIcon";

type Props = Readonly<{
  personId: string;
  personName: string;
  // The node the person is being viewed from: it is edited in the form above.
  nodeId: string;
}>;

// Where the person is: a state in each sede, grupo or ministerio (attendee of
// the youth group while a member of the church), editable one by one.
export const PersonMemberships = ({ personId, personName, nodeId }: Props) => {
  const alert = React.useContext(SnackbarContext);
  const router = useRouter();
  const { data: memberships, mutate } = useGetPeopleByIdMemberships(personId);
  const { data: mine } = useGetMeOrganizations();
  const [savingId, setSavingId] = React.useState<string>();
  const [removing, setRemoving] = React.useState<MembershipResponse | null>(
    null,
  );
  const [adding, setAdding] = React.useState<{
    id: string;
    name: string;
  } | null>(null);
  // At a church with a single location the person is of the location: the
  // church is not one more place.
  const sole = useSoleLocation().soleOf(nodeId);
  const { can } = usePermissions(sole?.location.id);
  const places = (memberships ?? []).filter(
    (membership) => membership.organizationId !== sole?.church.id,
  );

  if (!memberships) return <Loading />;

  const change = async (membership: MembershipResponse, state: MemberState) => {
    const id = membership.organizationId ?? "";
    setSavingId(id);
    try {
      await putPeopleByIdMembershipsByOrganizationId(
        personId,
        id,
        membershipBody(state),
      );
      await mutate();
      alert.showMessage("Guardado exitosamente");
    } catch (error_) {
      alert.showMessage(
        apiErrorMessage(error_, "No se pudo guardar. Intenta de nuevo."),
      );
    } finally {
      setSavingId(undefined);
    }
  };

  const options = addableNodes(withIds(mine), nodeId, [
    ...memberships.map((membership) => membership.organizationId ?? ""),
    ...(sole ? [sole.church.id] : []),
  ]);

  return (
    <FormSection
      title="Pertenece a"
      description="El estado es de cada lugar: puede ser asistente de un grupo y miembro de la iglesia."
    >
      <ListCard label="Lugares de la persona">
        {places.map((membership) => {
          const id = membership.organizationId ?? "";
          const here = id === nodeId;
          // Leaving the only location is leaving the church.
          const removable = id !== sole?.location.id || can("members.delete");
          const Icon = placeIconFor(
            membership.organizationName,
            membership.organizationType,
          );
          const state = isMemberState(membership.memberState)
            ? membership.memberState
            : "VISITOR";
          return (
            <Box
              component="li"
              key={id}
              sx={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: 1.75,
                px: { xs: 1.75, sm: 2.5 },
                py: 1.5,
              }}
            >
              <IconTile>
                <Icon fontSize="small" />
              </IconTile>
              <Box sx={{ flex: "1 1 140px", minWidth: 0 }}>
                <Typography sx={{ fontWeight: 600 }}>
                  {membership.organizationName}
                </Typography>
                <Typography variant="body2" sx={{ color: "text.secondary" }}>
                  {nodeTypeLabels[membership.organizationType ?? ""] ?? ""}
                </Typography>
              </Box>
              <Box
                sx={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "flex-end",
                  gap: 1,
                  ml: "auto",
                }}
              >
                {membership.positions?.map((position) => (
                  <StatusTag key={position} tone="brand">
                    {position}
                  </StatusTag>
                ))}
                {here ? (
                  <MemberStateTag state={state} note="se cambia arriba" />
                ) : (
                  <>
                    <Select
                      size="small"
                      value={state}
                      disabled={savingId === id}
                      inputProps={{
                        "aria-label": `Estado en ${membership.organizationName}`,
                      }}
                      onChange={(event) =>
                        change(membership, event.target.value as MemberState)
                      }
                      sx={{ minHeight: 44 }}
                    >
                      {memberStates.map((value) => (
                        <MenuItem key={value} value={value}>
                          {memberStateLabels[value]}
                        </MenuItem>
                      ))}
                    </Select>
                    {removable && (
                      <Button
                        color="error"
                        aria-label={`Quitar de ${membership.organizationName}`}
                        onClick={() => setRemoving(membership)}
                      >
                        Quitar
                      </Button>
                    )}
                  </>
                )}
              </Box>
            </Box>
          );
        })}
      </ListCard>
      {options.length > 0 && (
        <Autocomplete
          key={memberships.length}
          options={options}
          getOptionLabel={(option) => option.name ?? ""}
          groupBy={(option) => nodeTypeLabels[option.type ?? ""] ?? ""}
          sx={{ mt: 2 }}
          onChange={(_event, option) =>
            option && setAdding({ id: option.id, name: option.name ?? "" })
          }
          renderInput={(params) => (
            <TextField
              {...params}
              label="Agregar a una sede, grupo o ministerio"
            />
          )}
        />
      )}
      <AddToNodeDialog
        key={adding?.id}
        person={adding ? { id: personId, name: personName } : null}
        nodeId={adding?.id ?? ""}
        nodeName={adding?.name ?? ""}
        close={() => setAdding(null)}
        onAdded={() => mutate()}
      />
      <DeletePersonDialog
        key={removing?.organizationId}
        person={removing ? { id: personId, name: personName } : null}
        nodeId={removing?.organizationId ?? ""}
        nodeType={removing?.organizationType as OrganizationResponseType}
        close={() => setRemoving(null)}
        onDeleted={() => {
          // Removed from the only location, the person left the church: there
          // is nobody to show here any more.
          if (removing?.organizationId === sole?.location.id && sole) {
            router.push(`/portal/${nodeId}/person`);
          } else {
            mutate();
          }
        }}
      />
    </FormSection>
  );
};
