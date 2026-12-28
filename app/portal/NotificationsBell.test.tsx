import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import useSWR, { SWRConfig, type SWRConfiguration } from "swr";
import useSWRMutation from "swr/mutation";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { NotificationResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { NotificationsBell } from "./NotificationsBell";

// The API in memory: what the bell reads is what it last wrote.
const api = vi.hoisted(() => {
  const state = {
    notices: [] as { id?: string; read?: boolean; title?: string }[],
  };
  const read = (matches: (id?: string) => boolean) => {
    state.notices = state.notices.map((notice) =>
      matches(notice.id) ? { ...notice, read: true } : notice,
    );
  };
  return {
    state,
    count: vi.fn(async () => ({
      count: state.notices.filter((notice) => !notice.read).length,
    })),
    list: vi.fn(async ({ page, size }: { page: number; size: number }) => ({
      content: state.notices.slice(page * size, (page + 1) * size),
      last: (page + 1) * size >= state.notices.length,
    })),
    markRead: vi.fn(async (id: string) => read((other) => other === id)),
    markAllRead: vi.fn(async () => read(() => true)),
  };
});

vi.mock("@/app/(api)/generated", () => ({
  useGetMeNotificationsUnreadCount: ({ swr }: { swr: SWRConfiguration }) =>
    useSWR("unread-count", api.count, swr),
  getMeNotifications: api.list,
  getGetMeNotificationsKey: (params: object) => ["notifications", params],
  postMeNotificationsByIdRead: api.markRead,
  usePostMeNotificationsReadAll: () =>
    useSWRMutation("read-all", api.markAllRead),
}));

const accepted: NotificationResponse = {
  id: "n1",
  type: "INVITATION_ACCEPTED",
  title: "Invitación aceptada",
  text: "Ana aceptó tu invitación a Sede Centro.",
  createdAt: new Date(2030, 1, 2, 19, 0),
  read: false,
  target: { screen: "PERSON", organizationId: "sede", personId: "ana" },
};
const old: NotificationResponse = {
  id: "n2",
  title: "Otro aviso",
  text: "Algo pasó en tu iglesia.",
  createdAt: new Date(2030, 0, 1),
  read: true,
  target: { screen: "ORGANIZATION", organizationId: "iglesia" },
};

// Twenty to a page: these fill one and start the next.
const many = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    ...old,
    id: `m${index}`,
    title: `Aviso ${index}`,
    read: false,
  }));
const titles = () =>
  screen
    .getAllByRole("listitem")
    .map((item) => item.textContent?.match(/Aviso \d+/)?.[0]);

const showMessage = vi.fn();
const renderBell = () =>
  render(
    <SnackbarContext.Provider value={{ message: "", showMessage }}>
      <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
        <NotificationsBell />
      </SWRConfig>
    </SnackbarContext.Provider>,
  );

const openBell = async (name: string | RegExp = /Avisos/) => {
  const user = userEvent.setup();
  renderBell();
  await user.click(await screen.findByRole("button", { name }));
  return user;
};
const bell = (name: string) =>
  screen.findByRole("button", { name, hidden: true });
// A notice is a link to its target, or a button when it leads nowhere.
const notice = async (title: string) => {
  const item = (await screen.findByText(title)).closest("a, [role=button]");
  if (!(item instanceof HTMLElement)) throw new Error(`no notice «${title}»`);
  return item;
};

beforeEach(() => {
  api.state.notices = [accepted, old];
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("NotificationsBell", () => {
  it("shows the unread count and does not ask for the list until it opens", async () => {
    renderBell();

    expect(await bell("Avisos: 1 sin leer")).toBeTruthy();
    expect(api.list).not.toHaveBeenCalled();
  });

  it("lists title, text and date in the order of the API and tags the unread", async () => {
    await openBell("Avisos: 1 sin leer");

    const first = await notice("Invitación aceptada");
    expect(first.textContent).toContain(accepted.text);
    expect(first.textContent).toContain("2 de febrero 2030");
    expect(first.textContent).toContain("Nuevo");
    const items = screen.getAllByRole("listitem").map((i) => i.textContent);
    expect(items[0]).toContain("Invitación aceptada");
    expect(items[1]).toContain("Otro aviso");
    expect(items[1]).not.toContain("Nuevo");
  });

  it("links each notice to its target", async () => {
    await openBell();

    expect((await notice("Invitación aceptada")).getAttribute("href")).toBe(
      "/portal/sede/person/ana",
    );
    expect((await notice("Otro aviso")).getAttribute("href")).toBe(
      "/portal/iglesia",
    );
  });

  it("marks a notice as read when it opens", async () => {
    const user = await openBell();

    await user.click(await notice("Invitación aceptada"));

    expect(api.markRead).toHaveBeenCalledWith("n1");
    expect(await bell("Avisos")).toBeTruthy();
  });

  it.each([
    ["a deleted node", undefined],
    ["a screen it does not know", { screen: "EVENT", organizationId: "sede" }],
  ])("only marks as read a notice about %s", async (_, target) => {
    api.state.notices = [{ ...accepted, target } as NotificationResponse];
    const user = await openBell();
    const item = await notice("Invitación aceptada");

    expect(item.getAttribute("href")).toBeNull();
    await user.click(item);

    expect(api.markRead).toHaveBeenCalledWith("n1");
    expect(await bell("Avisos")).toBeTruthy();
  });

  it("keeps the count and says why when a notice cannot be marked", async () => {
    api.markRead.mockRejectedValueOnce(new Error("sin red"));
    const user = await openBell();

    await user.click(await notice("Invitación aceptada"));

    await waitFor(() =>
      expect(showMessage).toHaveBeenCalledWith(
        "No se pudo marcar el aviso como leído",
      ),
    );
    expect(await bell("Avisos: 1 sin leer")).toBeTruthy();
  });

  it("marks everything as read", async () => {
    const user = await openBell();
    await notice("Invitación aceptada");

    await user.click(
      screen.getByRole("button", { name: "Marcar todo como leído" }),
    );

    expect(await bell("Avisos")).toBeTruthy();
    await waitFor(() => expect(screen.queryByText("Nuevo")).toBeNull());
    expect(
      screen.queryByRole("button", { name: "Marcar todo como leído" }),
    ).toBeNull();
    // The focus stays inside, so Escape still closes the panel.
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("says why when everything cannot be marked", async () => {
    api.markAllRead.mockRejectedValueOnce(new Error("sin red"));
    const user = await openBell();

    await user.click(
      await screen.findByRole("button", { name: "Marcar todo como leído" }),
    );

    await waitFor(() =>
      expect(showMessage).toHaveBeenCalledWith(
        "No se pudieron marcar los avisos como leídos",
      ),
    );
    expect(await bell("Avisos: 1 sin leer")).toBeTruthy();
  });

  it("says there are no notices", async () => {
    api.state.notices = [];
    await openBell("Avisos");

    expect(await screen.findByText("No tienes avisos")).toBeTruthy();
  });

  it("shows that the list is loading", async () => {
    api.list.mockReturnValueOnce(new Promise(() => {}));
    await openBell();

    expect(screen.getByRole("progressbar", { name: "Cargando" })).toBeTruthy();
  });

  it("says the list failed and loads it again on demand", async () => {
    api.list.mockRejectedValueOnce(new Error("sin red"));
    const user = await openBell();

    expect((await screen.findByRole("alert")).textContent).toBe(
      "No se pudieron cargar los avisos.",
    );
    await user.click(screen.getByRole("button", { name: "Reintentar" }));

    expect(await notice("Invitación aceptada")).toBeTruthy();
    expect(document.activeElement?.textContent).toBe("Avisos");
  });

  it("adds the next page below with «Ver más», until there are no more", async () => {
    api.state.notices = many(25);
    const user = await openBell();
    await notice("Aviso 0");
    expect(titles()).toHaveLength(20);

    await user.click(screen.getByRole("button", { name: "Ver más" }));

    await notice("Aviso 24");
    expect(titles()).toEqual(many(25).map((n) => n.title));
    expect(api.list).toHaveBeenLastCalledWith({ page: 1, size: 20 });
    expect(screen.queryByRole("button", { name: "Ver más" })).toBeNull();
    expect(document.activeElement?.textContent).toContain("Aviso 20");
  });

  it("neither repeats nor skips a notice when one arrives between pages", async () => {
    api.state.notices = many(25);
    const user = await openBell();
    await notice("Aviso 0");

    const arrived = { ...old, id: "new", title: "Aviso 99" };
    api.state.notices = [arrived, ...api.state.notices];
    await user.click(screen.getByRole("button", { name: "Ver más" }));

    await notice("Aviso 99");
    expect(titles()).toEqual([arrived, ...many(25)].map((n) => n.title));
  });

  it("keeps what is shown when the next page fails, and tries again", async () => {
    api.state.notices = many(25);
    const user = await openBell();
    await notice("Aviso 0");
    api.list.mockRejectedValueOnce(new Error("sin red"));

    await user.click(screen.getByRole("button", { name: "Ver más" }));
    expect((await screen.findByRole("alert")).textContent).toBe(
      "No se pudieron cargar más avisos.",
    );
    expect(titles()).toHaveLength(20);

    await user.click(screen.getByRole("button", { name: "Ver más" }));
    await notice("Aviso 24");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("marks as read the notices of every page shown", async () => {
    api.state.notices = many(25);
    const user = await openBell();
    await notice("Aviso 0");
    await user.click(screen.getByRole("button", { name: "Ver más" }));
    await notice("Aviso 24");

    await user.click(
      screen.getByRole("button", { name: "Marcar todo como leído" }),
    );

    await waitFor(() => expect(screen.queryByText("Nuevo")).toBeNull());
    expect(titles()).toHaveLength(25);
  });

  // The API answers the first page and keeps failing the second.
  const failSecondPage = () => {
    const answer = api.list.getMockImplementation();
    api.list.mockImplementation(async (params) => {
      if (params.page === 1 || !answer) throw new Error("sin red");
      return answer(params);
    });
    return () => answer && api.list.mockImplementation(answer);
  };

  it("updates the pages shown while the next one keeps failing", async () => {
    api.state.notices = many(25);
    const user = await openBell();
    await notice("Aviso 0");
    const restore = failSecondPage();
    try {
      await user.click(screen.getByRole("button", { name: "Ver más" }));
      await screen.findByRole("alert");

      await user.click(
        screen.getByRole("button", { name: "Marcar todo como leído" }),
      );
      await waitFor(() => expect(screen.queryByText("Nuevo")).toBeNull());

      // What arrives later shows too.
      api.state.notices = [
        { ...old, id: "new", title: "Aviso 99" },
        ...api.state.notices,
      ];
      await user.keyboard("{Escape}");
      await user.click(await bell("Avisos"));
      expect(await notice("Aviso 99")).toBeTruthy();
    } finally {
      restore();
    }
  });

  it("asks for the count every minute, only while the tab is visible", async () => {
    vi.useFakeTimers();
    const visibility = vi.spyOn(document, "visibilityState", "get");
    const minute = () => act(() => vi.advanceTimersByTimeAsync(60_000));
    try {
      renderBell();
      await act(() => vi.advanceTimersByTimeAsync(0));
      expect(api.count).toHaveBeenCalledTimes(1);

      await minute();
      expect(api.count).toHaveBeenCalledTimes(2);

      visibility.mockReturnValue("hidden");
      await minute();
      await minute();
      expect(api.count).toHaveBeenCalledTimes(2);

      visibility.mockReturnValue("visible");
      await minute();
      expect(api.count).toHaveBeenCalledTimes(3);
    } finally {
      visibility.mockRestore();
      vi.useRealTimers();
    }
  });
});
