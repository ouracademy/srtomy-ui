"use client";

import { useAuth0 } from "@auth0/auth0-react";
import React from "react";
import Loading from "../(components)/Loading";
import { paymentReturnOf } from "../paymentReturn";

// Coming back from paying, the address with the result is kept across the
// sign-in. Anywhere else it brings to /portal.
const signInOptions = () => {
  const { pathname, search } = globalThis.location;
  const returnTo = paymentReturnOf(pathname + search);
  return returnTo ? { appState: { returnTo } } : undefined;
};

// Single place that sends anonymous visitors to Auth0. Children (and their
// authenticated requests) are not rendered until there is a session. The
// backend is still the authority on permissions.
export const RequireAuth = ({ children }: { children: React.ReactNode }) => {
  const { isLoading, isAuthenticated, loginWithRedirect } = useAuth0();

  React.useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      loginWithRedirect(signInOptions());
    }
  }, [isLoading, isAuthenticated, loginWithRedirect]);

  if (isLoading || !isAuthenticated) return <Loading />;

  return <>{children}</>;
};
