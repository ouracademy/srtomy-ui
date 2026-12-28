import { useGetMeOrganizations } from "@/app/(api)/generated";
import {
  churchOf,
  soleLocationOf,
  withIds,
} from "@/app/(components)/organizationTree";
import { useFlag } from "./flags/FlagsProvider";

// The one place where the portal decides that a church with a single location
// is that location. With the flag release_single_location off, no church is.
export const useSoleLocation = () => {
  const on = useFlag("release_single_location");
  const { data, isLoading } = useGetMeOrganizations({
    swr: { enabled: on },
  });
  const nodes = on ? withIds(data) : [];
  const soleOf = (id: string | undefined) =>
    id ? soleLocationOf(nodes, id) : undefined;

  return {
    /** The list that answers is still on its way: decide nothing yet. */
    isPending: on && isLoading,
    /** The list is missing, loading or failed: a node may be a sole location. */
    isUnknown: on && !data,
    nodes,
    churchOf: (id: string) => churchOf(nodes, id),
    soleOf,
    /** Whether `id` is the only location of its church. */
    atSole: (id: string | undefined) => !!id && soleOf(id)?.location.id === id,
  };
};
