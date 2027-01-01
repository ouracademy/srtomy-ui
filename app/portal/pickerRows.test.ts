import { describe, expect, it } from "vitest";
import {
  hasSeveralLocations,
  soleLocationOf,
  type OrganizationNode,
} from "@/app/(components)/organizationTree";
import { pickerRows } from "./pickerRows";
import { soleChurchNodes } from "./soleLocation.test-utils";

// The rows as the hook answers: with the flag off no church is sole or split.
const rows = (
  nodes: OrganizationNode[],
  { on = true, readsMembers = false } = {},
) =>
  pickerRows(nodes, {
    soleOf: (id) => (on ? soleLocationOf(nodes, id) : undefined),
    isSplit: (id) => on && hasSeveralLocations(nodes, id),
    hidesGroups: () => readsMembers,
  }).map(({ label, detail, depth }) => [label, detail, depth]);

const location = ["Sede Principal", "Iglesia Vida Nueva", 0];
const group = ["Grupo Mujeres", "Grupo", 1];
const asToday = [
  ["Iglesia Vida Nueva", "Iglesia", 0],
  ["Sede Principal", "Sede", 1],
  ["Grupo Mujeres", "Grupo", 2],
];

describe("pickerRows with one location", () => {
  it("leaves the church out and names it under the location", () => {
    expect(rows(soleChurchNodes(1), { readsMembers: true })).toEqual([
      location,
    ]);
  });

  it.each([
    ["only leads a group", { location: false, church: false }],
    ["is a member without members.read", { location: true, church: true }],
  ])("lists the groups under it to who %s", (_case, access) => {
    const nodes = soleChurchNodes(1).map((node) => ({
      ...node,
      accessible: node.id === "group" || access[node.id as keyof typeof access],
    }));

    expect(rows(nodes)).toEqual([location, group]);
  });

  it("does the same for each church", () => {
    const other: OrganizationNode[] = [
      { id: "b", name: "Iglesia Betel", type: "CHURCH", locationCount: 1 },
      { id: "bl", name: "Sede Sur", type: "LOCATION", parentId: "b" },
    ];

    expect(
      rows([...soleChurchNodes(1), ...other], { readsMembers: true }),
    ).toEqual([["Sede Sur", "Iglesia Betel", 0], location]);
  });

  it("does not take a church as sole when its location is not listed", () => {
    expect(rows(soleChurchNodes(1).slice(0, 1))).toEqual([
      ["Iglesia Vida Nueva", "Iglesia", 0],
    ]);
  });
});

describe("pickerRows with two locations", () => {
  it("lists the locations and, apart below, «Iglesia»", () => {
    const nodes = soleChurchNodes(2);

    expect(rows(nodes, { readsMembers: true })).toEqual([
      ["Sede Principal", "Sede", 0],
      group,
      ["Iglesia", "Iglesia Vida Nueva", 0],
    ]);
  });
});

describe("pickerRows with several churches", () => {
  const other: OrganizationNode[] = [
    { id: "b", name: "Iglesia Betel", type: "CHURCH", locationCount: 2 },
    { id: "bp", name: "Sede Principal", type: "LOCATION", parentId: "b" },
  ];

  it("names the church under each location of a church with two", () => {
    const nodes = [...soleChurchNodes(2), ...other];

    expect(rows(nodes, { readsMembers: true })).toEqual([
      ["Sede Principal", "Iglesia Betel", 0],
      ["Iglesia", "Iglesia Betel", 0],
      ["Sede Principal", "Iglesia Vida Nueva", 0],
      group,
      ["Iglesia", "Iglesia Vida Nueva", 0],
    ]);
  });

  it("finds a location by the name of its church", () => {
    const nodes = [...soleChurchNodes(2), ...other];
    const found = pickerRows(nodes, {
      soleOf: () => undefined,
      isSplit: () => true,
      hidesGroups: () => false,
    }).filter((row) => row.text.includes("Betel"));

    expect(found.map((row) => row.node.id)).toEqual(["bp", "b"]);
  });
});

describe("pickerRows as before", () => {
  it.each([1, 2])("with the flag off and %s locations", (count) => {
    expect(rows(soleChurchNodes(count), { on: false })).toEqual(asToday);
  });

  it("when the API sends no count", () => {
    expect(rows(soleChurchNodes(undefined))).toEqual(asToday);
  });
});
