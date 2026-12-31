import type { MyOrganizationResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";

// The API returns the user's nodes flat (GET /me/organizations); these helpers
// rebuild what the screens need: breadcrumbs, the church of a node, and a tree.

export type OrganizationNode = MyOrganizationResponse & { id: string };

export type OrganizationTreeNode = OrganizationNode & {
  depth: number;
  children: OrganizationTreeNode[];
};

const byId = (nodes: OrganizationNode[]) =>
  new Map(nodes.map((node) => [node.id, node]));

/** The chain from the church down to `id` (both included), or [] if unknown. */
export const pathTo = (
  nodes: OrganizationNode[],
  id: string,
): OrganizationNode[] => {
  const index = byId(nodes);
  const path: OrganizationNode[] = [];
  let current = index.get(id);
  while (current && !path.includes(current)) {
    path.unshift(current);
    current = current.parentId ? index.get(current.parentId) : undefined;
  }
  return path;
};

/** The church (tree root) that `id` belongs to. */
export const churchOf = (
  nodes: OrganizationNode[],
  id: string,
): OrganizationNode | undefined => pathTo(nodes, id)[0];

/** Whether `id` is a church (the root of a tree), not a location, group or ministry. */
export const isChurch = (nodes: OrganizationNode[], id: string): boolean =>
  nodes.find((node) => node.id === id)?.type === "CHURCH";

export type SoleLocation = {
  church: OrganizationNode;
  location: OrganizationNode;
};

/**
 * The church of `id` and its only location, when the API says the church has
 * just one. The locations in `nodes` are never counted: the user may see one of
 * several.
 */
export const soleLocationOf = (
  nodes: OrganizationNode[],
  id: string,
): SoleLocation | undefined => {
  const church = churchOf(nodes, id);
  if (church?.locationCount !== 1) return undefined;
  const location = nodes.find(
    (node) => node.parentId === church.id && node.type === "LOCATION",
  );
  return location && { church, location };
};

/** Whether the API says the church of `id` has two locations or more. */
export const hasSeveralLocations = (
  nodes: OrganizationNode[],
  id: string,
): boolean => (churchOf(nodes, id)?.locationCount ?? 0) > 1;

/** One tree per church, children sorted by name, with their depth. */
export const buildForest = (
  nodes: OrganizationNode[],
): OrganizationTreeNode[] => {
  const childrenOf = new Map<string | undefined, OrganizationNode[]>();
  for (const node of nodes) {
    const siblings = childrenOf.get(node.parentId) ?? [];
    siblings.push(node);
    childrenOf.set(node.parentId, siblings);
  }
  const ids = new Set(nodes.map((node) => node.id));
  const build = (
    node: OrganizationNode,
    depth: number,
  ): OrganizationTreeNode => ({
    ...node,
    depth,
    children: sortByName(childrenOf.get(node.id) ?? []).map((child) =>
      build(child, depth + 1),
    ),
  });
  // A root is a church, or a node whose parent the user cannot see.
  const roots = nodes.filter(
    (node) => !node.parentId || !ids.has(node.parentId),
  );
  return sortByName(roots).map((root) => build(root, 0));
};

/** Depth-first list of a forest, handy to render it as an indented list. */
export const flatten = (
  forest: OrganizationTreeNode[],
): OrganizationTreeNode[] =>
  forest.flatMap((node) => [node, ...flatten(node.children)]);

const sortByName = <T extends { name?: string }>(list: T[]) =>
  [...list].sort((a, b) => (a.name ?? "").localeCompare(b.name ?? "", "es"));

/** Keeps only the nodes with an id (the API always sends one). */
export const withIds = (
  nodes: MyOrganizationResponse[] | undefined,
): OrganizationNode[] =>
  (nodes ?? []).filter((node): node is OrganizationNode => Boolean(node.id));

export const nodeTypeLabels: Record<string, string> = {
  CHURCH: "Iglesia",
  LOCATION: "Sede",
  GROUP: "Grupo",
  MINISTRY: "Ministerio",
};
