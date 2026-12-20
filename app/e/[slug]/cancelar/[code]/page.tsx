"use client";

import React from "react";
import { deletePublicRegistrationsByCancelCode } from "@/app/(api)/generated";
import { apiErrorMessage } from "@/app/(components)/apiErrorMessage";
import { CancelRegistrationPage } from "./CancelRegistrationPage";
import type { RouteProps } from "@/app/(components)/routeParams";

// /e/{slug}/cancelar/{code}: the link to cancel a sign-up, for whoever kept it.
export default function CancelRegistrationRoute(
  props: Readonly<RouteProps<"code" | "slug">>,
) {
  const { slug, code } = React.use(props.params);

  return (
    <CancelRegistrationPage
      slug={slug}
      onCancel={async () => {
        try {
          await deletePublicRegistrationsByCancelCode(code);
          return null;
        } catch (error_) {
          return apiErrorMessage(
            error_,
            "No se encontró la inscripción. Quizá ya se canceló",
          );
        }
      }}
    />
  );
}
