import { isApiError } from "./errors";

// When a plan does not allow what the person is doing, srtomy-api answers 402
// with a problem+json whose `detail` is the reason, in Spanish. Any screen can
// cause one (registering person 51, opening a second location), so the client
// announces it here and the notice of the portal listens, instead of each
// screen handling it by itself.
const EVENT = "srtomy:plan-limit";

export type PlanLimit = Readonly<{ detail: string }>;

const fallback = "Tu plan no permite esto. Revisa Plan y pagos.";

// The limit a failed request carries, if it is a 402 of the API.
export const planLimitOf = (error: unknown): PlanLimit | undefined => {
  if (!isApiError(error) || error.response?.status !== 402) return undefined;
  const detail = (error.response.data as { detail?: unknown } | undefined)
    ?.detail;
  return {
    detail: typeof detail === "string" && detail.trim() ? detail : fallback,
  };
};

export const notifyPlanLimit = (limit: PlanLimit) =>
  globalThis.dispatchEvent(
    new CustomEvent<PlanLimit>(EVENT, { detail: limit }),
  );

// Calls `listener` with every limit announced; returns how to stop listening.
export const onPlanLimit = (listener: (limit: PlanLimit) => void) => {
  const handle = (event: Event) =>
    listener((event as CustomEvent<PlanLimit>).detail);
  globalThis.addEventListener(EVENT, handle);
  return () => globalThis.removeEventListener(EVENT, handle);
};
