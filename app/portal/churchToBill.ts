import {
  churchOf,
  type OrganizationNode,
} from "@/app/(components)/organizationTree";

// The church whose plan applies to where the person is: the one of the node, or,
// outside a node, their only church. None if it cannot be told.
export const churchToBill = (
  nodes: OrganizationNode[],
  nodeId: string | undefined,
): string | undefined => {
  const churches = nodeId
    ? [churchOf(nodes, nodeId)]
    : nodes.filter((node) => node.type === "CHURCH");
  const [church] = churches;
  return churches.length === 1 && church?.type === "CHURCH"
    ? church.id
    : undefined;
};

// Whether the person is on a node of a church they cannot see, because they only
// have access to a part of it: someone else manages its plan.
export const isChurchOutOfReach = (
  nodes: OrganizationNode[],
  nodeId: string | undefined,
): boolean => {
  const root = nodeId ? churchOf(nodes, nodeId) : undefined;
  return root !== undefined && root.type !== "CHURCH";
};
