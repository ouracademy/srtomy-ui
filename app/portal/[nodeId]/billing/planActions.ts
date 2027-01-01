import { format, parseISO, subDays } from "date-fns";
import type {
  BillingResponse,
  PlanResponse,
} from "@/app/(api)/generated/aPIOvejafiel.schemas";

export type PaidPlan = "BASIC" | "COMPLETE";
export type Months = 1 | 12;
export type PayChoice = Readonly<{ plan: PaidPlan; months: Months }>;

// What the card of a plan offers to whoever manages the payments.
export type PlanActions =
  | { kind: "none" }
  // Completo is paid: Básico can be paid once it ends, on `lastDay`.
  | { kind: "blocked"; lastDay: string }
  | { kind: "pay"; options: ReadonlyArray<PayChoice & { label: string }> };

// The last day of the plan in force. `paidUntil` also covers a plan already paid
// and waiting (`nextPlan`), so then it is the day before that one starts.
const lastDayInForce = (paidUntil: string, nextPlanStartsOn?: string) =>
  nextPlanStartsOn
    ? format(subDays(parseISO(nextPlanStartsOn), 1), "yyyy-MM-dd")
    : paidUntil;

export const planActions = (
  { plan: current, status, paidUntil, nextPlanStartsOn }: BillingResponse,
  { plan, monthlyPrice, yearlyPrice }: PlanResponse,
): PlanActions => {
  // A plan without price (null in the API) cannot be paid.
  if ((plan !== "BASIC" && plan !== "COMPLETE") || !monthlyPrice) {
    return { kind: "none" };
  }
  // The trial and a plan linked by hand have nothing paid to renew.
  const paid = status !== "TRIAL" && paidUntil ? paidUntil : undefined;
  if (paid && plan === "BASIC" && current === "COMPLETE") {
    return {
      kind: "blocked",
      lastDay: lastDayInForce(paid, nextPlanStartsOn),
    };
  }
  const verb = paid && current === plan ? "Renovar" : "Pagar";
  const options = [{ plan, months: 1 as Months, label: `${verb} un mes` }];
  if (yearlyPrice) {
    options.push({ plan, months: 12, label: `${verb} un año` });
  }
  return { kind: "pay", options };
};
