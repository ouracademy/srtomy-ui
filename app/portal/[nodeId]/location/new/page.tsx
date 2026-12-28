"use client";

import { useRouter } from "next/navigation";
import React from "react";
import { useSWRConfig } from "swr";
import {
  getGetMeOrganizationsKey,
  postOrganizationsLocations,
} from "@/app/(api)/generated";
import { emptySocialLinks } from "@/app/(components)/SocialLinks";
import { defaultVisibility } from "@/app/(components)/visibility";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { useIsShownByPlanDialog } from "@/app/portal/useIsShownByPlanDialog";
import { LocationForm } from "../LocationForm";
import { toOrganizationPayload } from "../LocationSchema";
import type { RouteProps } from "@/app/(components)/routeParams";

// A new location of the church that is the current node.
export default function NewLocationPage(props: Readonly<RouteProps<"nodeId">>) {
  const { nodeId } = React.use(props.params);
  const router = useRouter();
  const alert = React.useContext(SnackbarContext);
  const isShownByPlanDialog = useIsShownByPlanDialog();
  const { mutate } = useSWRConfig();

  return (
    <LocationForm
      title="Registrar sede"
      saveLabel="Guardar"
      initialValues={{
        name: "",
        address: "",
        phoneNumber: "+51",
        socialLinks: emptySocialLinks,
        ...defaultVisibility,
      }}
      submit={async (values) => {
        const location = await postOrganizationsLocations({
          ...toOrganizationPayload(values, {}),
          parentId: nodeId,
        }).catch((error: unknown) => {
          if (isShownByPlanDialog(error)) return undefined;
          throw error;
        });
        if (!location) return;
        await mutate(getGetMeOrganizationsKey());
        // Stay on the church: switching without saying so is confusing.
        alert.showMessage(
          `Sede "${values.name.trim()}" registrada. Para verla, cámbiese desde el selector de arriba (Iglesia › Sede › Grupo).`,
          {
            label: "Ir a la sede",
            onClick: () => router.push(`/portal/${location.id}`),
          },
        );
        router.push(`/portal/${nodeId}/groups`);
      }}
    />
  );
}
