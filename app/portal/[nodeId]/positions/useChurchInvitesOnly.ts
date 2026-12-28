import { useGetPeopleByIdMemberships } from "@/app/(api)/generated";
import { usePermissions } from "@/app/(hooks)/usePermissions";
import { useSoleLocation } from "@/app/portal/useSoleLocation";

// On the only location of a church the API also invites who is of the church
// and not of the location, but that takes `invitations.send` on the church.
export const useChurchInvitesOnly = (nodeId: string, personId?: string) => {
  const sole = useSoleLocation().soleOf(nodeId);
  const { can } = usePermissions(sole?.church.id);
  const ask =
    Boolean(personId) &&
    sole?.location.id === nodeId &&
    !can("invitations.send");
  const { data, isLoading } = useGetPeopleByIdMemberships(personId ?? "", {
    swr: { enabled: ask },
  });
  const isIn = (id?: string) =>
    data?.some((membership) => membership.organizationId === id);

  return {
    /** Not known yet whether this user may invite the person. */
    isPending: ask && isLoading,
    /** Only who administers the church may invite the person. */
    onlyChurch: ask && !isIn(nodeId) && Boolean(isIn(sole?.church.id)),
  };
};
