"use client";

import { useAuth0 } from "@auth0/auth0-react";
import { useRouter } from "next/navigation";
import React from "react";
import { useSWRConfig } from "swr";
import {
  getGetMeOrganizationsKey,
  postInvitationsByTokenAccept,
  useGetMe,
  useGetPublicInvitationsByToken,
} from "@/app/(api)/generated";
import { apiErrorMessage } from "@/app/(components)/apiErrorMessage";
import Loading from "@/app/(components)/Loading";
import { ResourceError } from "@/app/(components)/ResourceError";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { suggestedNames, type PersonName } from "@/app/(components)/userNames";
import { InvitationAccept } from "./InvitationAccept";
import type { RouteProps } from "@/app/(components)/routeParams";

// Public page of an invitation link (/invitacion/{token}). Anyone can read
// what the invitation is; accepting needs a session, whose verified email the
// API compares with the invited one.
export default function InvitationPage(props: Readonly<RouteProps<"token">>) {
  const { token } = React.use(props.params);
  const router = useRouter();
  const alert = React.useContext(SnackbarContext);
  const { mutate } = useSWRConfig();
  const { isAuthenticated, isLoading, loginWithRedirect, logout, user } =
    useAuth0();
  const { data: invitation, error } = useGetPublicInvitationsByToken(token);
  // Registers the user in the API; accepting needs them to exist there.
  const { data: me } = useGetMe({ swr: { enabled: isAuthenticated } });

  if (isLoading || (!invitation && !error)) return <Loading />;
  if (!invitation) return <ResourceError error={error} />;

  const accept = async (name?: PersonName): Promise<string | void> => {
    try {
      const joined = await postInvitationsByTokenAccept(token, name);
      await mutate(getGetMeOrganizationsKey());
      alert.showMessage("Invitación aceptada");
      router.push(`/portal/${joined.organizationId}`);
      return undefined;
    } catch (error_) {
      return apiErrorMessage(
        error_,
        "No se pudo aceptar la invitación. Intente nuevamente",
      );
    }
  };

  return (
    <InvitationAccept
      invitation={invitation}
      signedIn={isAuthenticated}
      currentEmail={me?.email}
      ready={Boolean(me)}
      signIn={() =>
        loginWithRedirect({
          appState: { returnTo: `/invitacion/${token}` },
          authorizationParams: { login_hint: invitation.email },
        })
      }
      signOut={() =>
        logout({
          logoutParams: {
            returnTo: `${globalThis.location.origin}/invitacion/${token}`,
          },
        })
      }
      suggestedName={suggestedNames(user)}
      accept={accept}
    />
  );
}
