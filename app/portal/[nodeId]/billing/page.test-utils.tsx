import { act, render } from "@testing-library/react";
import { StrictMode, Suspense } from "react";
import { SWRConfig, useSWRConfig } from "swr";
import { vi } from "vitest";
import type { BillingResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { SnackbarProvider } from "@/app/(components)/SnackbarContext";
import { FlagsProvider } from "@/app/portal/flags/FlagsProvider";
import BillingPage from "./page";

// A church on Gratis, as the API answers it. The prices are made up.
export const churchBilling = (
  over: Partial<BillingResponse> = {},
): BillingResponse => ({
  churchId: "c1",
  plan: "FREE",
  status: "FREE",
  people: 3,
  locations: 1,
  currency: "PEN",
  plans: [
    { plan: "FREE", name: "Gratis", monthlyPrice: 0, yearlyPrice: 0 },
    { plan: "BASIC", name: "Básico", monthlyPrice: 12, yearlyPrice: 120 },
    { plan: "COMPLETE", name: "Completo", monthlyPrice: 34, yearlyPrice: 340 },
  ],
  ...over,
});

// The portal says «No se pudo cargar» on any failed SWR request that does not
// handle its own error.
export const portalOnError = vi.fn();

// What the assistant does after a write: every SWR read is asked again.
const RevalidateAll = () => {
  const { mutate } = useSWRConfig();
  return <button onClick={() => void mutate(() => true)}>Releer todo</button>;
};

// The page as the portal mounts it, with its own SWR cache.
export const renderBillingPage = async ({
  on = true,
  nodeId = "c1",
  strict = false,
  revalidator = false,
} = {}) => {
  const params = Promise.resolve({ nodeId });
  const page = (
    <SWRConfig value={{ provider: () => new Map(), onError: portalOnError }}>
      {revalidator && <RevalidateAll />}
      <SnackbarProvider>
        <FlagsProvider values={{ release_plans_and_payments: on }}>
          <Suspense fallback={null}>
            <BillingPage params={params} />
          </Suspense>
        </FlagsProvider>
      </SnackbarProvider>
    </SWRConfig>
  );
  await act(async () => {
    render(strict ? <StrictMode>{page}</StrictMode> : page);
    await params;
  });
};

// A request that answers when the test says.
export const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((done, fail) => {
    resolve = done;
    reject = fail;
  });
  return { promise, resolve, reject };
};

export const apiError = (status: number, detail: string) => ({
  isAxiosError: true,
  response: { status, data: { detail } },
});
