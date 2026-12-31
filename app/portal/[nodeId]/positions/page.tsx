"use client";

import { Box } from "@mui/material";
import React from "react";
import {
  deleteInvitationsById,
  deleteOrganizationsByIdOwnersByBindingId,
  deletePositionsById,
  postOrganizationsByIdInvitations,
  postOrganizationsByIdOwners,
  postOrganizationsByIdPositions,
  putPositionsById,
  putPositionsByIdAccess,
  useGetIamPermissions,
  useGetMe,
  useGetMeOrganizations,
  useGetOrganizationsById,
  useGetOrganizationsByIdAccess,
  useGetOrganizationsByIdInvitations,
  useGetOrganizationsByIdPositions,
  useGetPeopleById,
  useGetPositionsSuggestions,
} from "@/app/(api)/generated";
import { apiErrorMessage } from "@/app/(components)/apiErrorMessage";
import Loading from "@/app/(components)/Loading";
import { PageHeader } from "@/app/(components)/PageHeader";
import { ResourceError } from "@/app/(components)/ResourceError";
import { SegmentedFilter } from "@/app/(components)/SegmentedFilter";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { usePermissions } from "@/app/(hooks)/usePermissions";
import { churchOf, withIds } from "@/app/(components)/organizationTree";
import { AccessList, OwnersPanel } from "./AccessManager";
import { InvitationsPanel } from "./InvitationsPanel";
import { PositionsManager } from "./PositionsManager";
import type { RouteProps } from "@/app/(components)/routeParams";
import { useSoleLocation } from "@/app/portal/useSoleLocation";

type TabName = "positions" | "access" | "owners" | "invitations";

// Positions belong to the church, so every node of a church shows the same
// list. The screen has everything about who can do what: the positions and
// their permissions, the people who have access and why, and the Owners.
export default function PositionsPage(props: Readonly<RouteProps<"nodeId">>) {
  const { nodeId } = React.use(props.params);
  const alert = React.useContext(SnackbarContext);
  // Coming back from registering a person to invite: ?tab=invitaciones&persona=id.
  const query = new URLSearchParams(
    React.useSyncExternalStore(
      () => () => undefined,
      () => globalThis.location.search,
      () => "",
    ),
  );
  const invitePersonId = query.get("persona") ?? "";
  const [chosenTab, setChosenTab] = React.useState<TabName | null>(null);
  const tab: TabName =
    chosenTab ??
    (query.get("tab") === "invitaciones" ? "invitations" : "positions");
  const { data: invitePerson, isLoading: loadingInvitePerson } =
    useGetPeopleById(invitePersonId, {
      swr: { enabled: invitePersonId !== "" },
    });
  const { data: nodes } = useGetMeOrganizations();
  const { data: me } = useGetMe();
  const church = churchOf(withIds(nodes), nodeId);
  const { can: canInChurch } = usePermissions(church?.id);
  const { can } = usePermissions(nodeId);
  const atSole = useSoleLocation().atSole(nodeId);
  const canReadAccess = can("iam.read");
  const canInvite = can("invitations.send");
  const { data: node } = useGetOrganizationsById(nodeId);
  const {
    data: positions,
    error,
    isLoading,
    mutate,
  } = useGetOrganizationsByIdPositions(nodeId);
  const { data: suggestions } = useGetPositionsSuggestions();
  const { data: catalog } = useGetIamPermissions();
  const { data: access, mutate: mutateAccess } = useGetOrganizationsByIdAccess(
    nodeId,
    { swr: { enabled: canReadAccess } },
  );

  const { data: invitations, mutate: mutateInvitations } =
    useGetOrganizationsByIdInvitations(nodeId, {
      swr: {
        enabled: canInvite,
        // Emails still in the queue leave within minutes: keep looking.
        refreshInterval: (latest) =>
          latest?.some((invitation) => invitation.emailStatus === "PENDING")
            ? 20000
            : 0,
      },
    });

  if (isLoading || (invitePersonId !== "" && loadingInvitePerson)) {
    return <Loading />;
  }
  if (!positions) return <ResourceError error={error} />;

  const run = async (action: () => Promise<unknown>, message: string) => {
    try {
      await action();
    } catch (error_) {
      alert.showMessage(
        apiErrorMessage(
          error_,
          "No se pudo guardar. ¿Ya existe un cargo con ese nombre?",
        ),
      );
      return;
    }
    await Promise.all([mutate(), mutateAccess()]);
    alert.showMessage(message);
  };

  // Sends the invitation. Resolves to false when the email was given up; a refusal
  // (for example a position with more permissions than the user has) is
  // shown and rethrown so the form keeps what was typed.
  const invite = async (
    request: Parameters<typeof postOrganizationsByIdInvitations>[1],
  ) => {
    try {
      const result = await postOrganizationsByIdInvitations(nodeId, request);
      await mutateInvitations();
      // The email leaves right after the invitation is saved; it is normal to see it queued.
      const status = result.invitation?.emailStatus;
      let message = "Invitación guardada; el correo sale en unos segundos";
      if (status === "SENT") message = "Invitación enviada";
      if (status === "FAILED") {
        message = "Invitación guardada; el correo no salió";
      }
      alert.showMessage(message);
      return status !== "FAILED";
    } catch (error_) {
      alert.showMessage(
        apiErrorMessage(error_, "No se pudo invitar. Intente nuevamente"),
      );
      throw error_;
    }
  };

  const isChurch = node?.type === "CHURCH";
  // Owners are the church's. From its only location they are read from that
  // node's access, which includes them, and written on the church.
  const hasOwners = isChurch || (atSole && canInChurch("iam.read"));
  const ownersOf = atSole ? (church?.id ?? nodeId) : nodeId;
  // There, the API also asks to be an Owner to add or remove one.
  const canManageOwners = atSole
    ? canInChurch("iam.manage") &&
      (access ?? []).some(
        (entry) => entry.source === "DIRECT" && entry.userId === me?.id,
      )
    : can("iam.manage");
  const current: TabName =
    (tab === "access" && !canReadAccess) ||
    (tab === "owners" && !hasOwners) ||
    (tab === "invitations" && !canInvite)
      ? "positions"
      : tab;

  const tabs: { value: TabName; label: string }[] = [
    { value: "positions", label: "Cargos" },
  ];
  if (canReadAccess) {
    tabs.push({ value: "access", label: "Personas con acceso" });
    if (hasOwners) tabs.push({ value: "owners", label: "Propietarios" });
  }
  if (canInvite) tabs.push({ value: "invitations", label: "Invitaciones" });

  return (
    <Box>
      <PageHeader
        title="Cargos y accesos"
        subtitle="Cada cargo puede dar permisos en la aplicación: quien lo tenga podrá hacer eso en su sede, grupo o ministerio y en todo lo que cuelga de él."
      />
      <Box sx={{ mb: 3 }}>
        <SegmentedFilter
          label="Cargos y accesos"
          value={current}
          options={tabs}
          onChange={setChosenTab}
        />
      </Box>
      <Box>
        {current === "positions" && (
          <PositionsManager
            positions={positions}
            suggestions={suggestions ?? []}
            catalog={catalog ?? []}
            canManage={canInChurch("positions.manage")}
            currentEmail={me?.email}
            onCreate={(name, permissions) =>
              run(
                () =>
                  postOrganizationsByIdPositions(nodeId, { name, permissions }),
                "Cargo agregado",
              )
            }
            onRename={(id, name) =>
              run(() => putPositionsById(id, { name }), "Cargo renombrado")
            }
            onSetPermissions={(id, permissions) =>
              run(
                () => putPositionsByIdAccess(id, { permissions }),
                "Permisos actualizados",
              )
            }
            onDelete={(id) =>
              run(() => deletePositionsById(id), "Cargo eliminado")
            }
          />
        )}
        {current === "access" && (
          <AccessList entries={access ?? []} currentUserId={me?.id} />
        )}
        {current === "invitations" && (
          <InvitationsPanel
            key={invitePerson?.id ?? "none"}
            nodeId={nodeId}
            initialPerson={invitePerson}
            invitations={invitations ?? []}
            positions={positions}
            onInvite={invite}
            onRevoke={(id) =>
              run(() => deleteInvitationsById(id), "Invitación cancelada").then(
                async () => {
                  await mutateInvitations();
                },
              )
            }
          />
        )}
        {current === "owners" && (
          <OwnersPanel
            entries={access ?? []}
            currentUserId={me?.id}
            canManage={canManageOwners}
            onAddOwner={(email) =>
              run(
                () => postOrganizationsByIdOwners(ownersOf, { email }),
                "Propietario agregado",
              )
            }
            onRemoveOwner={(bindingId) =>
              run(
                () =>
                  deleteOrganizationsByIdOwnersByBindingId(ownersOf, bindingId),
                "Propietario quitado",
              )
            }
          />
        )}
      </Box>
    </Box>
  );
}
