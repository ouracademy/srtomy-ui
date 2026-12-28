import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NoticeList } from "./NoticeList";

const notices = [
  { id: "n1", title: "Primer aviso", read: true },
  { id: "n2", title: "Segundo aviso", read: true },
];

const onMore = vi.fn();
const list = (props: Partial<Parameters<typeof NoticeList>[0]> = {}) => (
  <NoticeList
    notices={notices.slice(0, 1)}
    onOpen={() => {}}
    hasMore
    loadingMore={false}
    failedMore={false}
    onMore={onMore}
    {...props}
  />
);
const more = () => screen.getByRole("button", { name: "Ver más" });

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("NoticeList", () => {
  it("offers «Ver más» only while there are more pages", () => {
    const { rerender } = render(list());
    expect(more()).toBeTruthy();

    rerender(list({ hasMore: false }));
    expect(screen.queryByRole("button", { name: "Ver más" })).toBeNull();
  });

  it("keeps the focus and asks only once while the page loads", async () => {
    const user = userEvent.setup();
    const { rerender } = render(list());
    await user.click(more());

    rerender(list({ loadingMore: true }));
    await user.click(more());

    expect(onMore).toHaveBeenCalledTimes(1);
    expect(more().getAttribute("aria-disabled")).toBe("true");
    expect(document.activeElement).toBe(more());
  });

  it("moves the focus to the first notice added, even with no button left", async () => {
    const user = userEvent.setup();
    const { rerender } = render(list());
    await user.click(more());

    rerender(list({ notices, hasMore: false }));

    expect(document.activeElement?.textContent).toContain("Segundo aviso");
  });

  it("skips a notice that arrived meanwhile when it moves the focus", async () => {
    const user = userEvent.setup();
    const { rerender } = render(list());
    await user.click(more());
    const arrived = { id: "n0", title: "Aviso recién llegado", read: false };

    rerender(list({ notices: [arrived, ...notices] }));

    expect(document.activeElement?.textContent).toContain("Segundo aviso");
  });

  it("says the next page failed and lets the user ask again", async () => {
    const user = userEvent.setup();
    render(list({ failedMore: true }));

    expect(screen.getByRole("alert").textContent).toBe(
      "No se pudieron cargar más avisos.",
    );
    expect(screen.getByText("Primer aviso")).toBeTruthy();
    await user.click(more());

    expect(onMore).toHaveBeenCalledTimes(1);
  });
});
