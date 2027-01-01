"use client";

import { useAuth0 } from "@auth0/auth0-react";
import React from "react";
import Loading from "../(components)/Loading";

// Single place that sends anonymous visitors to Auth0. Children (and their
// authenticated requests) are not rendered until there is a session. The
// backend is still the authority on permissions.
// Coming back from paying, Auth0 may ask to sign in again: the address with the
// result of the payment is kept. Anywhere else it brings to /portal.
const paymentReturn = () => {
  const { pathname, search } = globalThis.location;
  const paid =
    pathname.endsWith("/billing") && new URLSearchParams(search).has("pago");
  return paid ? { appState: { returnTo: pathname + search } } : undefined;
};

export const RequireAuth = ({ children }: { children: React.ReactNode }) => {
  const { isLoading, isAuthenticated, loginWithRedirect } = useAuth0();

  React.useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      loginWithRedirect(paymentReturn());
    }
  }, [isLoading, isAuthenticated, loginWithRedirect]);

  if (isLoading || !isAuthenticated) return <Loading />;

  return <>{children}</>;
};
