"use client";

import { Box } from "@mui/material";
import React from "react";
import { useSWRConfig } from "swr";
import {
  getGetMeOrganizationsKey,
  putOrganizationsById,
  putOrganizationsLocationsChildsById,
  useGetOrganizationsById,
} from "@/app/(api)/generated";
import type { OrganizationResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import Loading from "@/app/(components)/Loading";
import { ResourceError } from "@/app/(components)/ResourceError";
import { copyLink } from "@/app/(components)/copyLink";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { usePermissions } from "@/app/(hooks)/usePermissions";
import { apiErrorMessage } from "@/app/(components)/apiErrorMessage";
import { nodeTypeLabels } from "@/app/(components)/organizationTree";
import { LocationForm } from "./LocationForm";
import { toOrganizationForm, toOrganizationPayload } from "./LocationSchema";
import { useChurchName } from "./useChurchName";
import { GroupForm } from "./groups/GroupForm";
import {
  toGroupInitialValues,
  toUpdateLocationChildRequest,
} from "./groups/groupEdit";
import type { RouteProps } from "@/app/(components)/routeParams";

// Details of the current node, whatever its type. The nodes under it are in
// the «Sedes» / «Grupos» tab.
export default function NodeDetails(props: Readonly<RouteProps<"nodeId">>) {
  const { nodeId } = React.use(props.params);
  const {
    data: node,
    error,
    isLoading,
    mutate,
  } = useGetOrganizationsById(nodeId);
  const { can } = usePermissions(nodeId);

  if (isLoading) return <Loading />;
  if (!node) return <ResourceError error={error} />;

  const isGroup = node.type === "GROUP" || node.type === "MINISTRY";

  return (
    <Box>
      {isGroup ? (
        <GroupDetails node={node} canSave={can("org.update")} />
      ) : (
        <ChurchOrLocationDetails
          node={node}
          canSave={can("org.update")}
          onSaved={() => mutate()}
        />
      )}
    </Box>
  );
}

const ChurchOrLocationDetails = ({
  node,
  canSave,
  onSaved,
}: {
  node: OrganizationResponse;
  canSave: boolean;
  onSaved: () => void;
}) => {
  const alert = React.useContext(SnackbarContext);
  const { mutate } = useSWRConfig();
  const churchName = useChurchName(node.id);

  if (churchName.isLoading) return <Loading />;
  if (churchName.failed) return <ResourceError error={churchName.error} />;

  return (
    <LocationForm
      title={
        churchName.single
          ? "Datos de la iglesia"
          : `Datos de la ${nodeTypeLabels[node.type ?? ""]?.toLowerCase() ?? "organización"}`
      }
      nameLabel={churchName.single ? "Nombre de la sede" : undefined}
      initialValues={{
        ...toOrganizationForm(node),
        churchName: churchName.value,
      }}
      canSave={canSave}
      slug={node.slug}
      onCopy={(url) => copyLink(url, alert.showMessage)}
      submit={async (values) => {
        await putOrganizationsById(
          node.id ?? "",
          toOrganizationPayload(values, { description: node.description }),
        );
        let message = "Guardado exitosamente";
        try {
          await churchName.save(values.churchName);
        } catch (error) {
          message = `Se guardaron los datos de la sede, pero no el nombre de la iglesia. ${apiErrorMessage(error, "Intente nuevamente")}`;
        }
        onSaved();
        // The breadcrumb and the picker show node names.
        await mutate(getGetMeOrganizationsKey());
        alert.showMessage(message);
      }}
    />
  );
};

const GroupDetails = ({
  node,
  canSave,
}: {
  node: OrganizationResponse;
  canSave: boolean;
}) => {
  const alert = React.useContext(SnackbarContext);
  const { mutate } = useSWRConfig();

  return (
    <GroupForm
      initialValues={toGroupInitialValues(node)}
      canSave={canSave}
      slug={node.slug}
      onCopy={(url) => copyLink(url, alert.showMessage)}
      submit={async (values) => {
        try {
          await putOrganizationsLocationsChildsById(
            node.id ?? "",
            toUpdateLocationChildRequest(values),
          );
        } catch {
          alert.showMessage("No se pudo guardar. Intente nuevamente");
          return;
        }
        await mutate(getGetMeOrganizationsKey());
        alert.showMessage("Guardado exitosamente");
      }}
    />
  );
};
