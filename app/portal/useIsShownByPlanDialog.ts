import { planLimitOf } from "@/app/(api)/planLimit";
import { useFlag } from "./flags/FlagsProvider";

// Whether `PlanLimitDialog` already explains a failed request: a screen that
// shows its own error message stays quiet then, so there are not two.
export const useIsShownByPlanDialog = () => {
  const on = useFlag("release_plans_and_payments");
  return (error: unknown) => on && planLimitOf(error) !== undefined;
};
