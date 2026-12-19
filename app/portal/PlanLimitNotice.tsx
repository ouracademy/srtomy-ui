"use client";

import { Alert, Button, Snackbar } from "@mui/material";
import NextLink from "next/link";
import { useParams } from "next/navigation";
import React from "react";
import { onPlanLimit, type PlanLimit } from "@/app/(api)/planLimit";
import { useFlag } from "./flags/FlagsProvider";

// The notice for any 402 of srtomy-api (a limit of the plan): it says why, and
// leads to «Plan y pagos» of the node the person is on. It does not decide
// anything: the API says whether there is a limit. Hidden by the flag of plans
// and payments, like the screen it leads to.
export const PlanLimitNotice = () => {
  const on = useFlag("release_plans_and_payments");
  const nodeId = useParams<{ nodeId?: string }>().nodeId;
  const [limit, setLimit] = React.useState<PlanLimit>();

  React.useEffect(() => (on ? onPlanLimit(setLimit) : undefined), [on]);

  if (!on || !limit) return null;
  return (
    <Snackbar
      open
      anchorOrigin={{ vertical: "top", horizontal: "center" }}
      // Stays until the person closes it: it explains why something did not happen.
      onClose={(_, reason) => reason !== "clickaway" && setLimit(undefined)}
    >
      <Alert
        severity="warning"
        variant="filled"
        action={
          <>
            {nodeId && (
              <Button
                color="inherit"
                size="small"
                component={NextLink}
                href={`/portal/${nodeId}/billing`}
              >
                Ver planes
              </Button>
            )}
            <Button
              color="inherit"
              size="small"
              onClick={() => setLimit(undefined)}
            >
              Cerrar
            </Button>
          </>
        }
      >
        {limit.detail}
      </Alert>
    </Snackbar>
  );
};
