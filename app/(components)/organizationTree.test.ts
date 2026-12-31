import { describe, expect, it } from "vitest";
import {
  buildForest,
  churchOf,
  flatten,
  isChurch,
  pathTo,
  hasSeveralLocations,
  soleLocationOf,
  withIds,
  type OrganizationNode,
} from "./organizationTree";

const church: OrganizationNode = {
  id: "c",
  name: "Iglesia",
  type: "CHURCH",
  accessible: true,
};
const north: OrganizationNode = {
  id: "n",
  name: "Sede Norte",
  type: "LOCATION",
  parentId: "c",
  accessible: true,
};
const center: OrganizationNode = {
  id: "s",
  name: "Sede Centro",
  type: "LOCATION",
  parentId: "c",
  accessible: true,
};
const youth: OrganizationNode = {
  id: "y",
  name: "Jóvenes",
  type: "MINISTRY",
  parentId: "s",
  accessible: true,
};
const cell: OrganizationNode = {
  id: "g",
  name: "Célula",
  type: "GROUP",
  parentId: "y",
  accessible: true,
};
const nodes = [cell, north, church, youth, center];

describe("pathTo", () => {
  it("walks from the church down to the node", () => {
    expect(pathTo(nodes, "g").map((node) => node.id)).toEqual([
      "c",
      "s",
      "y",
      "g",
    ]);
  });

  it("is empty for an unknown node", () => {
    expect(pathTo(nodes, "nope")).toEqual([]);
  });

  it("stops on a cycle instead of looping forever", () => {
    const a: OrganizationNode = { id: "a", parentId: "b" };
    const b: OrganizationNode = { id: "b", parentId: "a" };
    expect(pathTo([a, b], "a").map((node) => node.id)).toEqual(["b", "a"]);
  });
});

describe("churchOf", () => {
  it("is the root of the path", () => {
    expect(churchOf(nodes, "y")?.id).toBe("c");
  });
});

describe("buildForest", () => {
  it("nests children by name with their depth", () => {
    const forest = buildForest(nodes);

    expect(forest).toHaveLength(1);
    expect(forest[0]?.children.map((node) => node.name)).toEqual([
      "Sede Centro",
      "Sede Norte",
    ]);
    expect(flatten(forest).map((node) => [node.name, node.depth])).toEqual([
      ["Iglesia", 0],
      ["Sede Centro", 1],
      ["Jóvenes", 2],
      ["Célula", 3],
      ["Sede Norte", 1],
    ]);
  });

  it("makes a node whose parent is not visible a root", () => {
    expect(buildForest([cell]).map((node) => node.id)).toEqual(["g"]);
  });
});

describe("withIds", () => {
  it("drops nodes without id and tolerates no data", () => {
    expect(withIds([{ name: "x" }, church])).toEqual([church]);
    expect(withIds(undefined)).toEqual([]);
  });
});

describe("isChurch", () => {
  const nodes = [church, center, youth];

  it("tells that the node is a church", () => {
    expect(isChurch(nodes, "c")).toBe(true);
  });

  it("tells that a location, a ministry or an unknown node is not", () => {
    expect(isChurch(nodes, "s")).toBe(false);
    expect(isChurch(nodes, "y")).toBe(false);
    expect(isChurch(nodes, "zz")).toBe(false);
  });

  it("follows the node when the person moves from the church to a location and back", () => {
    expect([church, center].map((n) => isChurch(nodes, n.id))).toEqual([
      true,
      false,
    ]);
  });
});

const churchWith = (locationCount?: number): OrganizationNode[] => [
  { id: "c", type: "CHURCH", locationCount },
  { id: "l", type: "LOCATION", parentId: "c" },
  { id: "g", type: "GROUP", parentId: "l" },
];

describe("soleLocationOf", () => {
  it.each(["c", "l", "g"])("is found from %s", (id) => {
    expect(soleLocationOf(churchWith(1), id)?.location.id).toBe("l");
  });

  it.each([2, undefined])(
    "takes the API's word over the listed locations (%s)",
    (count) => {
      expect(soleLocationOf(churchWith(count), "l")).toBeUndefined();
    },
  );
});

describe("hasSeveralLocations", () => {
  it.each([
    [2, true],
    [1, false],
    [undefined, false],
  ])("with a count of %s answers %s", (count, several) => {
    expect(hasSeveralLocations(churchWith(count), "c")).toBe(several);
  });
});
