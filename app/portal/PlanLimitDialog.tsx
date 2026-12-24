"use client";

import { Button, Dialog, DialogTitle } from "@mui/material";
import { useParams } from "next/navigation";
import React from "react";
import { onPlanLimit, type PlanLimit } from "@/app/(api)/planLimit";
import { useFlag } from "./flags/FlagsProvider";
import { PlanLimitContent } from "./PlanLimitContent";
import { useLastFocused } from "./useLastFocused";

const CLASS_NAME = "PlanLimitDialog";

// The dialog for any 402 of srtomy-api (a limit of the plan). It does not decide
// anything: the API says whether there is a limit. The screen behind stays as it
// was. Hidden by the flag of plans and payments, like the screen it leads to.
export const PlanLimitDialog = () => {
  const on = useFlag("release_plans_and_payments");
  const nodeId = useParams<{ nodeId?: string }>().nodeId;
  const titleId = React.useId();
  const reasonId = React.useId();
  // `limit` outlives `open` so that the text does not vanish while it fades out.
  const [{ limit, open }, setState] = React.useState<{
    limit?: PlanLimit;
    open: boolean;
  }>({ open: false });
  const restoreFocus = useLastFocused(on && !open, CLASS_NAME);

  React.useEffect(
    () =>
      on
        ? onPlanLimit((next) =>
            // Requests that fail together open one dialog: the first one stays.
            setState((state) =>
              state.open ? state : { limit: next, open: true },
            ),
          )
        : undefined,
    [on],
  );

  if (!on || !limit) return null;
  const close = () => setState({ limit, open: false });

  return (
    <Dialog
      className={CLASS_NAME}
      open={open}
      onClose={close}
      fullWidth
      maxWidth="xs"
      aria-labelledby={titleId}
      aria-describedby={reasonId}
      disableRestoreFocus
      slotProps={{ transition: { onExited: restoreFocus } }}
    >
      <DialogTitle id={titleId}>Llegaste al tope de tu plan</DialogTitle>
      <PlanLimitContent
        limit={limit}
        nodeId={nodeId}
        reasonId={reasonId}
        onSeePlans={close}
        dismiss={<Button onClick={close}>Ahora no</Button>}
      />
    </Dialog>
  );
};
