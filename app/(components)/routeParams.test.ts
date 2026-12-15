import { describe, expectTypeOf, it } from "vitest";
import type { RouteProps } from "./routeParams";

describe("RouteProps", () => {
  it("types every param of the route as text, as Next passes them", () => {
    expectTypeOf<
      Awaited<RouteProps<"id" | "nodeId">["params"]>
    >().toEqualTypeOf<{ id: string; nodeId: string }>();
  });
});
