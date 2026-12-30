"use client";

import {
  postOrganizationsByIdPositions,
  postPeople,
} from "@/app/(api)/generated";
import type { PositionResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { resolvePositionIds } from "../positionSelection";
import { useRouter } from "next/navigation";
import {
  PersonForm,
  toPersonPayload,
} from "@/app/portal/[nodeId]/person/PersonForm";
import React from "react";
import { Button } from "@mui/material";
import Link from "next/link";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { returnToFrom } from "@/app/returnTo";
import { useIsShownByPlanDialog } from "@/app/portal/useIsShownByPlanDialog";
import { withPersonParam } from "./withPersonParam";
import type { RouteProps } from "@/app/(components)/routeParams";

export default function CreatePerson(props: Readonly<RouteProps<"nodeId">>) {
  const router = useRouter();
  const alert = React.useContext(SnackbarContext);
  const isShownByPlanDialog = useIsShownByPlanDialog();
  const params = React.use(props.params);
  const { nodeId } = params;
  // Positions this form already created, by name, so that saving again after a
  // failure reuses them: the API refuses a repeated name.
  const createdBefore = React.useRef(new Map<string, PositionResponse>());

  return (
    <PersonForm
      initialValues={{
        firstName: "",
        lastName: "",
        phoneNumber: "+51",
        email: "",
        memberState: "VISITOR",
        positions: [],
      }}
      submit={async (data) => {
        const positionIds = await resolvePositionIds(
          data.positions,
          async (name) => {
            const key = name.toLocaleLowerCase("es");
            const position =
              createdBefore.current.get(key) ??
              (await postOrganizationsByIdPositions(nodeId, { name }));
            createdBefore.current.set(key, position);
            return position;
          },
        );
        const personId = await postPeople(
          toPersonPayload(data, nodeId, positionIds),
        ).catch((error: unknown) => {
          if (!isShownByPlanDialog(error)) throw error;
          return undefined;
        });
        if (personId === undefined) return;
        alert.showMessage("Guardado exitosamente");
        // `?next=` sends the user back to what asked for the person (the
        // invitation dialog), with the new person in `persona`.
        const next = new URLSearchParams(globalThis.location.search).get(
          "next",
        );
        router.push(
          next
            ? withPersonParam(
                returnToFrom({ returnTo: next }, `/portal/${nodeId}/person`),
                personId,
              )
            : `/portal/${nodeId}/person`,
        );
      }}
      nodeId={nodeId}
      suggestMatches
      actions={
        <Button
          component={Link}
          href={`/portal/${nodeId}/person`}
          variant="outlined"
          color="inherit"
        >
          Cancelar
        </Button>
      }
    />
  );
}
