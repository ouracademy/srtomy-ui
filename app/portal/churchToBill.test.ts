import { describe, expect, it } from "vitest";
import type { OrganizationNode } from "@/app/(components)/organizationTree";
import { churchToBill, isChurchOutOfReach } from "./churchToBill";

const church = (id: string): OrganizationNode => ({ id, type: "CHURCH" });
const location: OrganizationNode = {
  id: "l1",
  type: "LOCATION",
  parentId: "c1",
};
const NODES: OrganizationNode[] = [
  church("c1"),
  location,
  { id: "g1", type: "GROUP", parentId: "l1" },
];

describe("churchToBill", () => {
  it.each([
    ["the church itself", NODES, "c1", "c1"],
    ["the church of a location", NODES, "l1", "c1"],
    ["the church of a group", NODES, "g1", "c1"],
    ["the only church, outside a node", NODES, undefined, "c1"],
    ["none with several churches", [church("c1"), church("c2")], undefined],
    ["none with no church", [], undefined],
    ["none for a church out of reach", [location], "l1"],
    ["none for an unknown node", NODES, "x"],
  ])("is %s", (_, nodes, nodeId, expected?: string) => {
    expect(churchToBill(nodes, nodeId)).toBe(expected);
  });
});

describe("isChurchOutOfReach", () => {
  it.each([
    ["on a location whose church is hidden", [location], "l1", true],
    ["on a location whose church is visible", NODES, "l1", false],
    ["while the churches have not loaded", [], "l1", false],
    ["outside a node", [location], undefined, false],
  ])("is told %s", (_, nodes, nodeId, expected) => {
    expect(isChurchOutOfReach(nodes, nodeId)).toBe(expected);
  });
});
