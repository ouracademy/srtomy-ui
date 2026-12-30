"use client";

import { Box, Button, DialogActions, Typography } from "@mui/material";
import NextLink from "next/link";
import type { ReactNode } from "react";
import { useGetOrganizationsByIdBilling } from "@/app/(api)/generated";
import type { PlanLimit } from "@/app/(api)/planLimit";
import { formatPrice } from "@/app/(components)/formatPrice";
import { usePermissions } from "@/app/(hooks)/usePermissions";
import { planThatSolves } from "./planThatSolves";

type PlanLimitContentProps = Readonly<{
  limit: PlanLimit;
  // The church that has the plan; without it there is no plan to show or manage.
  churchId: string | undefined;
  // There is a church, but the person cannot see it, let alone manage its plan.
  churchOutOfReach?: boolean;
  reasonId?: string;
  // Called when the person goes to «Plan y pagos».
  onSeePlans?: () => void;
  // The way out of whatever frames this, next to «Ver planes».
  dismiss?: ReactNode;
}>;

// Why a limit of the plan stopped the person, which plan solves it and what to
// do about it. Apart from the dialog so that other places can show the same.
export const PlanLimitContent = ({
  limit,
  churchId,
  churchOutOfReach,
  reasonId,
  onSeePlans,
  dismiss,
}: PlanLimitContentProps) => {
  const { can, isKnown } = usePermissions(churchId);
  // The reason is enough if this read fails: no toast of the portal on top.
  const { data: billing } = useGetOrganizationsByIdBilling(churchId ?? "", {
    swr: { enabled: Boolean(churchId), onError: () => undefined },
  });
  const plan = billing && planThatSolves(billing, limit.code);
  const currency = billing?.currency ?? "PEN";
  const known = Boolean(churchId) && isKnown;
  const canPay = known && can("billing.manage");

  return (
    <>
      <Box sx={{ px: 3, pb: 1 }}>
        <Typography id={reasonId}>{limit.detail}</Typography>
        {plan?.monthlyPrice != null && (
          <Box sx={{ mt: 2, p: 2, bgcolor: "mist", borderRadius: "12px" }}>
            <Typography sx={{ fontWeight: 600 }}>Plan {plan.name}</Typography>
            <Typography>
              {formatPrice(plan.monthlyPrice, currency)} al mes
              {plan.yearlyPrice != null &&
                ` o ${formatPrice(plan.yearlyPrice, currency)} al año`}
            </Typography>
          </Box>
        )}
        {(churchOutOfReach || (known && !canPay)) && (
          <Typography sx={{ mt: 2 }} color="text.secondary">
            Pide a un administrador de tu iglesia que cambie de plan
          </Typography>
        )}
      </Box>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        {dismiss}
        {canPay && (
          <Button
            variant="contained"
            component={NextLink}
            href={`/portal/${churchId}/billing`}
            onClick={onSeePlans}
          >
            Ver planes
          </Button>
        )}
      </DialogActions>
    </>
  );
};
