"use client";

import { useAuth0 } from "@auth0/auth0-react";
import { Stack } from "@mui/material";
import React from "react";
import {
  deletePublicRegistrationsByCancelCode,
  useGetMe,
  useGetMeEvents,
  useGetMeInvitations,
  useGetMeNodes,
  useGetMeOrganizations,
  useGetMeSharedEvents,
} from "@/app/(api)/generated";
import Loading from "@/app/(components)/Loading";
import { PageHeader } from "@/app/(components)/PageHeader";
import { ResourceError } from "@/app/(components)/ResourceError";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { apiErrorMessage } from "@/app/(components)/apiErrorMessage";
import MenuDrawer from "../MenuDrawer";
import { PendingInvitations } from "../PendingInvitations";
import { SharedWithMe } from "../SharedWithMe";
import { useAcceptInvitation } from "../useAcceptInvitation";
import { suggestedNames } from "@/app/(components)/userNames";
import { MyEvents } from "./MyEvents";
import { MyNodes } from "./MyNodes";

// "Mi espacio": what concerns the signed-in user whatever their access is, so
// it is open to anyone with a session. Only shows their own data (the API
// answers with that). The church directory lives in the menu of each node.
export default function MySpacePage() {
  const { user } = useAuth0();
  const alert = React.useContext(SnackbarContext);
  // Registers the user on first sign-in (and refreshes their email).
  const { error: meError } = useGetMe();
  const {
    data: organizations,
    error: organizationsError,
    isLoading,
  } = useGetMeOrganizations();
  const nodes = useGetMeNodes();
  const events = useGetMeEvents();
  const shared = useGetMeSharedEvents();
  const invitations = useGetMeInvitations();
  // What is already theirs by a place or by having gone is not listed again as
  // shared with them.
  const mine = new Set((events.data ?? []).map((event) => event.slug));
  const sharedOnly = (shared.data ?? []).filter(
    (event) => !mine.has(event.slug),
  );

  const cancelRegistration = async (cancelCode: string) => {
    try {
      await deletePublicRegistrationsByCancelCode(cancelCode);
    } catch (error_) {
      alert.showMessage(
        apiErrorMessage(error_, "No se pudo cancelar. Intenta nuevamente"),
      );
      throw error_;
    }
    await events.mutate();
    alert.showMessage("Inscripción cancelada");
  };

  const acceptInvitation = useAcceptInvitation(() => {
    // The new nodes and events show up here once refreshed.
    void nodes.mutate();
    void events.mutate();
    void invitations.mutate();
  });

  const myNodes = (
    <Section loading={nodes.isLoading} failed={!nodes.data} error={nodes.error}>
      <MyNodes nodes={nodes.data ?? []} />
    </Section>
  );
  // Invitations waiting for an answer go first; with none, the message that
  // says so goes last. The key keeps what was typed or answered when it moves.
  const waiting = Boolean(invitations.data?.length);
  const myInvitations = (
    <Section
      key="invitations"
      loading={invitations.isLoading}
      failed={!invitations.data}
      error={invitations.error}
    >
      <PendingInvitations
        invitations={invitations.data ?? []}
        suggestedName={suggestedNames(user)}
        accept={acceptInvitation}
        showEmpty
      />
    </Section>
  );

  return (
    <MenuDrawer>
      <PageHeader
        title="Mi espacio"
        subtitle="Lo tuyo, sin importar en qué sede o grupo estés."
      />
      {isLoading ? (
        <Loading />
      ) : !organizations ? (
        <ResourceError error={organizationsError ?? meError} />
      ) : (
        <Stack spacing={3.5} useFlexGap>
          {waiting && myInvitations}
          {events.data && !events.isLoading ? (
            <MyEvents
              events={events.data}
              onCancel={cancelRegistration}
              beside={myNodes}
            />
          ) : (
            <>
              <Section loading={events.isLoading} failed error={events.error} />
              {myNodes}
            </>
          )}
          <Section
            loading={shared.isLoading}
            failed={!shared.data}
            error={shared.error}
          >
            <SharedWithMe
              events={sharedOnly}
              showEmpty
              description="Eventos que otra persona te compartió y que todavía no son tuyos por inscripción ni asistencia."
            />
          </Section>
          {!waiting && myInvitations}
          {/* <Box>
            <Button
              component={NextLink}
              href="/portal?nueva=1"
              startIcon={<AddIcon />}
            >
              Agregar otra iglesia
            </Button>
          </Box> */}
        </Stack>
      )}
    </MenuDrawer>
  );
}

// Each section loads on its own, so one failing request does not hide the rest.
const Section = ({
  loading,
  failed,
  error,
  children,
}: Readonly<{
  loading: boolean;
  failed: boolean;
  error: unknown;
  children?: React.ReactNode;
}>) => {
  if (loading) return <Loading />;
  if (failed) return <ResourceError error={error} />;
  return <>{children}</>;
};
