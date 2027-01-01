import { useGetMeOrganizations } from "@/app/(api)/generated";
import {
  churchOf,
  hasSeveralLocations,
  soleLocationOf,
  withIds,
} from "@/app/(components)/organizationTree";
import { useFlag } from "./flags/FlagsProvider";

// The one place where the portal reads how many locations a church has, as the
// API says it. With the flag release_single_location off, it answers for no
// church.
export const useSoleLocation = () => {
  const on = useFlag("release_single_location");
  const { data, error } = useGetMeOrganizations({ swr: { enabled: on } });
  const nodes = on ? withIds(data) : [];
  const soleOf = (id: string | undefined) =>
    id ? soleLocationOf(nodes, id) : undefined;

  return {
    /** The list that answers is still on its way: decide nothing yet. */
    isPending: on && !data && !error,
    churchOf: (id: string) => churchOf(nodes, id),
    soleOf,
    /** Whether `id` is the only location of its church. */
    atSole: (id: string | undefined) => !!id && soleOf(id)?.location.id === id,
    /** Whether the church of `id` has two locations or more. */
    isSplit: (id: string) => hasSeveralLocations(nodes, id),
  };
};
