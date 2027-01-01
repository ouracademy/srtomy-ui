"use client";

import { useAuth0 } from "@auth0/auth0-react";
import { Box, Typography } from "@mui/material";
import { useRouter } from "next/navigation";
import React from "react";
import {
  getOrganizationsByIdChilds,
  postOrganizations,
  useGetMe,
  useGetMeInvitations,
  useGetMeSharedEvents,
  useGetMeOrganizations,
} from "@/app/(api)/generated";
import Loading from "../(components)/Loading";
import { PageHeader } from "../(components)/PageHeader";
import { ResourceError } from "../(components)/ResourceError";
import { SnackbarContext } from "../(components)/SnackbarContext";
import { CreateChurchForm } from "./CreateChurchForm";
import { toCreateChurchRequest } from "./CreateChurchSchema";
import MenuDrawer from "./MenuDrawer";
import { PendingInvitations } from "./PendingInvitations";
import { SharedWithMe } from "./SharedWithMe";
import { withIds } from "@/app/(components)/organizationTree";
import { useAcceptInvitation } from "./useAcceptInvitation";
import { suggestedNames } from "@/app/(components)/userNames";
import { heldPaymentReturn, releasePaymentReturn } from "../paymentReturn";

// Entry point of the portal. Someone who already belongs to a church lands on
// "Mi espacio", from where they open any of their nodes; someone new creates
// their church.
// `?nueva=1` shows the form even to members, to create another church.
export default function PortalHome() {
  const router = useRouter();
  const { user } = useAuth0();
  const alert = React.useContext(SnackbarContext);
  // Registers the user on first sign-in (and refreshes their email).
  const { error: meError } = useGetMe();
  const {
    data,
    error,
    isLoading,
    mutate: mutateOrganizations,
  } = useGetMeOrganizations();
  // Accepting links the user to their person of the church; the landing logic
  // then opens "Mi espacio" from the refreshed tree.
  const acceptInvitation = useAcceptInvitation(() => router.push("/portal"));
  const { data: invitations } = useGetMeInvitations();
  const { data: sharedEvents } = useGetMeSharedEvents();
  const nodes = withIds(data);
  const wantsNewChurch =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).has("nueva");
  // Once the church is created the list refreshes with the new location; that
  // must not send the user to "Mi espacio" before the push to the location.
  const [created, setCreated] = React.useState(false);
  const goToMySpace =
    !wantsNewChurch && !created && nodes.some((node) => node.accessible);

  // Signing in again on the way back from paying goes on to the payment, not to
  // "Mi espacio".
  const [paymentPath] = React.useState(heldPaymentReturn);

  React.useEffect(() => {
    if (paymentPath) {
      releasePaymentReturn();
      router.replace(paymentPath);
    } else if (goToMySpace) router.replace("/portal/me");
  }, [paymentPath, goToMySpace, router]);

  if (isLoading || paymentPath || goToMySpace) return <Loading />;
  if (!data) return <ResourceError error={error ?? meError} />;

  const createChurch = async (
    values: Parameters<typeof toCreateChurchRequest>[0],
  ) => {
    const church = await postOrganizations(toCreateChurchRequest(values));
    const [location] = await getOrganizationsByIdChilds(church.id ?? "");
    setCreated(true);
    await mutateOrganizations();
    alert.showMessage(
      `Iglesia registrada. Está en la sede "${location?.name ?? "principal"}"; puede cambiar de iglesia, sede o grupo desde el selector de arriba.`,
    );
    router.push(`/portal/${location?.id ?? church.id}`);
  };

  return (
    <MenuDrawer
      aside={
        <Box component="blockquote" sx={{ m: 0, px: 1.5, py: 1, fontSize: 14 }}>
          Mejores son dos que uno; porque tienen mejor paga de su trabajo.
          Porque si caen, el uno levantará a su compañero; pero ¡ay del solo!
          que cuando caiga, no habrá segundo que lo levante.
          <br />
          <br />
          <em>Eclesiastés 4:9-10 (Reina-Valera 1960)</em>
        </Box>
      }
    >
      <PageHeader title="Bienvenido" />
      <SharedWithMe events={sharedEvents ?? []} />
      <PendingInvitations
        invitations={invitations ?? []}
        suggestedName={suggestedNames(user)}
        accept={acceptInvitation}
      />
      <Typography gutterBottom>
        Registre su iglesia y su primera sede para empezar. Si su iglesia ya usa
        Oveja fiel, pida a su pastor o líder que lo invite.
      </Typography>
      <CreateChurchForm
        submit={createChurch}
        creatorName={suggestedNames(user)}
      />
    </MenuDrawer>
  );
}
