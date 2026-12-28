import {
  buildForest,
  flatten,
  type OrganizationNode,
  type OrganizationTreeNode,
  type SoleLocation,
} from "@/app/(components)/organizationTree";

export type PickerRow = OrganizationTreeNode & {
  label: string;
  // The only location of its church, which stands for both.
  sole: boolean;
};

const plain = (node: OrganizationTreeNode): PickerRow => ({
  ...node,
  label: node.name ?? "",
  sole: false,
});

/**
 * The rows of the picker, in order. A church with a single location is one row,
 * «Iglesia › Sede», with what hangs from either of them under it.
 */
export const pickerRows = (
  nodes: OrganizationNode[],
  soleOf: (id: string) => SoleLocation | undefined,
): PickerRow[] =>
  buildForest(nodes).flatMap((root) => {
    const sole = soleOf(root.id);
    const location = root.children.find(
      (child) => child.id === sole?.location.id,
    );
    if (!location) return flatten([root]).map(plain);
    return [
      {
        ...location,
        depth: root.depth,
        label: `${root.name} › ${location.name}`,
        sole: true,
      },
      ...flatten(location.children).map((node) =>
        plain({ ...node, depth: node.depth - 1 }),
      ),
      ...flatten(root.children.filter((child) => child !== location)).map(
        plain,
      ),
    ];
  });
