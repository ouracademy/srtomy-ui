import useSWR from "swr";
import { getOrganizationsByIdGrowthRange } from "@/app/(api)/generated";
import { selectionForPreset, toApiDate } from "@/app/(components)/dateRange";

const headcounts = async ([, ids]: readonly [string, string[]]) => {
  // The people of today come with any range; the API asks for one.
  const { start, end } = selectionForPreset("last-week", new Date());
  const range = { startDate: toApiDate(start), endDate: toApiDate(end) };
  const answers = await Promise.allSettled(
    ids.map((id) => getOrganizationsByIdGrowthRange(id, range)),
  );
  return new Map(
    answers.map((answer, index) => [
      ids[index],
      answer.status === "fulfilled" ? answer.value.current?.total : undefined,
    ]),
  );
};

// How many people each node has, by id. It only adds to the list: a node whose
// count is missing or failed simply shows none.
export const useHeadcounts = (ids: string[], enabled: boolean) => {
  const { data } = useSWR(
    enabled && ids.length > 0 ? (["headcounts", ids] as const) : null,
    headcounts,
    // One request per node: not again on every return to the window, and the
    // counts already there stay while a new node's arrives.
    { revalidateOnFocus: false, keepPreviousData: true },
  );
  return data;
};
