import { act, cleanup, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import PublicNodePage from "./page";

const api = vi.hoisted(() => ({ page: {}, replace: vi.fn() }));
vi.mock("@/app/(api)/generated", () => ({
  useGetPublicOrganizationsBySlug: () => ({
    data: api.page,
    isLoading: false,
  }),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: api.replace }),
}));

afterEach(() => {
  cleanup();
  api.replace.mockReset();
});

const open = (answer: object) => {
  api.page = { name: "Vida Nueva", socialLinks: {}, ...answer };
  return act(async () => {
    render(
      <React.Suspense>
        <PublicNodePage params={Promise.resolve({ slug: "sede" })} />
      </React.Suspense>,
    );
  });
};

describe("the public page of a node", () => {
  it("opens the church's page instead of its only location's", async () => {
    await open({ canonicalSlug: "iglesia" });

    expect(api.replace).toHaveBeenCalledExactlyOnceWith("/g/iglesia");
    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.getByRole("progressbar")).toBeTruthy();
  });

  it.each([
    ["without a canonical page", {}],
    ["that is the canonical one", { canonicalSlug: "sede" }],
  ])("stays on a page %s", async (_case, answer) => {
    await open(answer);

    expect(api.replace).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: "Vida Nueva" })).toBeTruthy();
  });
});
