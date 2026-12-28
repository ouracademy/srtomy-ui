import { describe, expect, it } from "vitest";
import { soleLocationOf, withIds } from "@/app/(components)/organizationTree";
import { pickerRows } from "./pickerRows";
import { soleChurchNodes } from "./soleLocation.test-utils";

const rows = (nodes: ReturnType<typeof soleChurchNodes>) => {
  const list = withIds(nodes as Parameters<typeof withIds>[0]);
  return pickerRows(list, (id) => soleLocationOf(list, id)).map(
    ({ label, depth }) => [label, depth],
  );
};

describe("pickerRows", () => {
  it("puts what hangs from the church or its only location under one row", () => {
    const ministry = {
      id: "ministry",
      name: "Alabanza",
      type: "MINISTRY",
      parentId: "church",
      accessible: true,
      locationCount: undefined,
    };

    expect(rows([...soleChurchNodes(1), ministry])).toEqual([
      ["Iglesia Vida Nueva › Sede Principal", 0],
      ["Grupo Mujeres", 1],
      ["Alabanza", 1],
    ]);
  });

  it("keeps the church and its locations apart otherwise", () => {
    expect(rows(soleChurchNodes(2))).toEqual([
      ["Iglesia Vida Nueva", 0],
      ["Sede Principal", 1],
      ["Grupo Mujeres", 2],
    ]);
  });

  it("does not take a church as sole when its location is not listed", () => {
    expect(rows(soleChurchNodes(1).slice(0, 1))).toEqual([
      ["Iglesia Vida Nueva", 0],
    ]);
  });
});
