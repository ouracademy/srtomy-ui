import {
  buildForest,
  flatten,
  nodeTypeLabels,
  type OrganizationNode,
  type OrganizationTreeNode,
  type SoleLocation,
} from "@/app/(components)/organizationTree";

export type PickerRow = {
  node: OrganizationTreeNode;
  label: string;
  // The line under the label.
  detail: string;
  depth: number;
  // Set apart from the rows above it.
  apart: boolean;
  // What the search looks into.
  text: string;
};

type Rules = Readonly<{
  soleOf: (id: string) => SoleLocation | undefined;
  isSplit: (id: string) => boolean;
  // Whether what hangs from this only location is found inside it instead.
  hidesGroups: (locationId: string) => boolean;
}>;

const row = (node: OrganizationTreeNode, depth = node.depth): PickerRow => ({
  node,
  label: node.name ?? "",
  detail: nodeTypeLabels[node.type ?? ""] ?? "",
  depth,
  apart: false,
  text: node.name ?? "",
});

/**
 * The rows of the picker, in order. A church with a single location is only its
 * location, with the church's name under it. With two or more, the church is
 * «Iglesia», below its locations, which also name it when there are several
 * churches.
 */
export const pickerRows = (
  nodes: OrganizationNode[],
  { soleOf, isSplit, hidesGroups }: Rules,
): PickerRow[] => {
  const forest = buildForest(nodes);
  const severalChurches =
    forest.filter((root) => root.type === "CHURCH").length > 1;
  return forest.flatMap((root) => {
    const sole = soleOf(root.id);
    const location = root.children.find(
      (child) => child.id === sole?.location.id,
    );
    if (location) {
      const only = {
        ...row(location, root.depth),
        detail: root.name ?? "",
        text: `${location.name} ${root.name}`,
      };
      if (hidesGroups(location.id)) return [only];
      const rest = root.children.filter((child) => child !== location);
      return [
        only,
        ...flatten(location.children).map((node) => row(node, node.depth - 1)),
        ...flatten(rest).map((node) => row(node)),
      ];
    }
    if (root.type === "CHURCH" && isSplit(root.id)) {
      const church = {
        ...row(root),
        label: "Iglesia",
        detail: root.name ?? "",
        apart: true,
        text: `Iglesia ${root.name}`,
      };
      const under = flatten(root.children).map((node) => {
        const plain = row(node, node.depth - 1);
        return severalChurches && node.type === "LOCATION"
          ? {
              ...plain,
              detail: root.name ?? "",
              text: `${node.name} ${root.name}`,
            }
          : plain;
      });
      return [...under, church];
    }
    return flatten([root]).map((node) => row(node));
  });
};
