import { env } from "../env";
import { apiUrl } from "./client";
import type { PlansResponse } from "./generated/aPIOvejafiel.schemas";

// The generated module of the tag carries SWR hooks, which a server component
// cannot import, so the path is named here (srtomy-api `GET /public/plans`).
const PATH = "/v1/public/plans";
// The landing renders on the server for every request: a slow or failing API
// must not hold the page, so past this the landing shows no prices.
const TIMEOUT_MS = 2000;
// The API lets the catalog be kept this long (Cache-Control of srtomy-api).
const REVALIDATE_SECONDS = 300;

/** The plans of srtomy-api for the landing; undefined when it did not answer. */
export async function fetchPublicPlans(): Promise<PlansResponse | undefined> {
  const origin = env.SERVER_API_URL ?? apiUrl;
  try {
    const response = await fetch(`${origin}${PATH}`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!response.ok) return undefined;
    return (await response.json()) as PlansResponse;
  } catch {
    return undefined;
  }
}
