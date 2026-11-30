import { describe, expect, it } from "vitest";
import { isDeletion, isWrite } from "./approval";

describe("approval helpers", () => {
  it("tells writes from reads and deletions from other writes", () => {
    expect(isWrite("post_events")).toBe(true);
    expect(isWrite("get_events")).toBe(false);
    expect(isDeletion("delete_people_id")).toBe(true);
    expect(isDeletion("put_events_id")).toBe(false);
  });
});
