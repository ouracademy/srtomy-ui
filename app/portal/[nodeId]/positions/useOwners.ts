import { useGetOrganizationsByIdAccess } from "@/app/(api)/generated";
import type { AccessEntryResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import type { OrganizationNode } from "@/app/(components)/organizationTree";
import { usePermissions } from "@/app/(hooks)/usePermissions";
import { useSoleLocation } from "@/app/portal/useSoleLocation";

type OwnersContext = Readonly<{
  nodeId: string;
  church: OrganizationNode | undefined;
  meId: string | undefined;
  // Who has access to the current node.
  access: AccessEntryResponse[] | undefined;
}>;

// The Owners are the church's. On the church they come with its access list;
// the only location of a church also shows them, read and changed on the church
// with the permissions held there.
export const useOwners = ({ nodeId, church, meId, access }: OwnersContext) => {
  const sole = useSoleLocation().atSole(nodeId) ? church : undefined;
  const { can: canInChurch } = usePermissions(church?.id);
  const { can } = usePermissions(nodeId);
  const readsSole = Boolean(sole) && canInChurch("iam.read");
  const { data: churchAccess, mutate } = useGetOrganizationsByIdAccess(
    sole?.id ?? "",
    { swr: { enabled: readsSole } },
  );
  const entries = (sole ? churchAccess : access) ?? [];
  // Only an Owner adds or removes Owners, whatever their positions allow.
  const isOwner = entries.some(
    (entry) => entry.source === "DIRECT" && entry.userId === meId,
  );

  return {
    nodeId: sole?.id ?? nodeId,
    entries,
    mutate,
    /** Whether the tab is there, given what the current node says on its own. */
    shown: (onChurch: boolean) => (sole ? readsSole : onChurch),
    canManage: sole ? canInChurch("iam.manage") && isOwner : can("iam.manage"),
  };
};
