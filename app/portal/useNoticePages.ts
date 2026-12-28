"use client";

import * as React from "react";
import { unstable_serialize, useSWRConfig } from "swr";
import useSWRInfinite from "swr/infinite";
import {
  getGetMeNotificationsKey,
  getMeNotifications,
} from "@/app/(api)/generated";
import type { PageNotificationResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";

const PAGE_SIZE = 20;

// `failed` stands for a page that has never arrived.
type Page = PageNotificationResponse & { failed?: boolean };
type PageKey = ReturnType<typeof getGetMeNotificationsKey>;

// The key of each page of the list; none while the panel has not been opened,
// nor past the last page.
const pageKey = (opened: boolean) => (page: number, previous: Page | null) =>
  opened && !previous?.last
    ? getGetMeNotificationsKey({ page, size: PAGE_SIZE })
    : null;

// A notice that arrives between two pages pushes the others down, so one can
// come in both: it is shown once.
const uniqueNotices = (pages: Page[]) => [
  ...new Map(
    pages
      .flatMap((page) => page.content ?? [])
      .map((notice) => [notice.id, notice]),
  ).values(),
];

// The notices of the bell's list, a page at a time.
export const useNoticePages = (opened: boolean) => {
  const { cache } = useSWRConfig();
  // Marked as read here. A page that could not be asked again still says they
  // are not.
  const [readHere, setReadHere] = React.useState<ReadonlySet<string>>(
    new Set(),
  );

  // One page that fails would discard the answer of all of them: past the
  // first, it keeps its last copy, and the others go on updating.
  const askPage = async (key: PageKey): Promise<Page> => {
    const [, params] = key;
    try {
      return await getMeNotifications(params);
    } catch (error) {
      if (!params?.page) throw error;
      const last = cache.get(unstable_serialize(key))?.data as Page | undefined;
      return last ?? { failed: true };
    }
  };

  // Every page is asked again together: keeping an old one would skip the
  // notices pushed down to it, or leave it as unread. The bell says its own
  // errors, so the portal's message for a failed read stays quiet.
  const list = useSWRInfinite(pageKey(opened), askPage, {
    revalidateAll: true,
    onError: () => {},
  });

  const pages = list.data?.filter((page) => !page.failed);
  const notices =
    pages &&
    uniqueNotices(pages).map((notice) =>
      notice.id && readHere.has(notice.id) ? { ...notice, read: true } : notice,
    );
  // The page «Ver más» asked for is not here: on its way, or it failed.
  const pageFailed = Boolean(list.data?.at(-1)?.failed);
  const missing =
    pageFailed || Boolean(list.data && list.data.length < list.size);

  return {
    notices,
    failed: !notices && Boolean(list.error),
    hasMore: pages?.at(-1)?.last === false,
    loadingMore: missing && list.isValidating,
    failedMore: pageFailed || (missing && Boolean(list.error)),
    loadMore: () => void list.setSize((pages?.length ?? 0) + 1),
    reload: () => list.mutate(),
    markRead: (ids: (string | undefined)[]) =>
      setReadHere(
        (before) =>
          new Set([...before, ...ids.filter((id) => id !== undefined)]),
      ),
  };
};
