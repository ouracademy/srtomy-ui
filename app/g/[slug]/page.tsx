"use client";

import { useRouter } from "next/navigation";
import React from "react";
import { useGetPublicOrganizationsBySlug } from "@/app/(api)/generated";
import Loading from "@/app/(components)/Loading";
import { ResourceError } from "@/app/(components)/ResourceError";
import { publicPagePath } from "@/app/(components)/visibility";
import { PublicPage } from "./PublicPage";
import type { RouteProps } from "@/app/(components)/routeParams";

// Public page of a church, location, group or ministry (/g/{slug}). Anyone
// with the link can open it; one that is not public answers 404.
export default function PublicNodePage(props: Readonly<RouteProps<"slug">>) {
  const { slug } = React.use(props.params);
  const { data, error, isLoading } = useGetPublicOrganizationsBySlug(slug);

  // A location that is the only one of its church has no page of its own.
  const router = useRouter();
  const canonical =
    data?.canonicalSlug === slug ? undefined : data?.canonicalSlug;
  React.useEffect(() => {
    if (canonical) router.replace(publicPagePath(canonical));
  }, [canonical, router]);

  if (isLoading || canonical) return <Loading />;
  if (!data) return <ResourceError error={error} />;
  return <PublicPage page={data} />;
}
