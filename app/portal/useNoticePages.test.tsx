import { cleanup, renderHook, waitFor, act } from "@testing-library/react";
import type { ReactNode } from "react";
import { SWRConfig } from "swr";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useNoticePages } from "./useNoticePages";

const api = vi.hoisted(() => ({ list: vi.fn() }));
vi.mock("@/app/(api)/generated", () => ({
  getMeNotifications: api.list,
  getGetMeNotificationsKey: (params: object) => ["notifications", params],
}));

const wrapper = ({ children }: Readonly<{ children: ReactNode }>) => (
  <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
    {children}
  </SWRConfig>
);
const page = (number: number, title: string) => ({
  content: [{ id: `n${number}`, title, read: false }],
  last: number === 1,
});

afterEach(cleanup);

describe("useNoticePages", () => {
  it("keeps the last copy of a loaded page that fails, and updates the others", async () => {
    api.list.mockImplementation(async ({ page: n }) => page(n, `vieja ${n}`));
    const { result } = renderHook(() => useNoticePages(true), { wrapper });
    await waitFor(() => expect(result.current.notices).toHaveLength(1));
    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.notices).toHaveLength(2));

    api.list.mockImplementation(async ({ page: n }) => {
      if (n === 1) throw new Error("sin red");
      return page(n, "nueva 0");
    });
    await act(async () => void (await result.current.reload()));

    expect(result.current.notices?.map((notice) => notice.title)).toEqual([
      "nueva 0",
      "vieja 1",
    ]);
    expect(result.current.failedMore).toBe(false);

    act(() => result.current.markRead(["n1"]));
    expect(result.current.notices?.[1]?.read).toBe(true);
  });
});
