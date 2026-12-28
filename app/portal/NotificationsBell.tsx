"use client";

import NotificationsNoneIcon from "@mui/icons-material/NotificationsNone";
import {
  Badge,
  Box,
  Button,
  CircularProgress,
  IconButton,
  Popover,
  Typography,
} from "@mui/material";
import * as React from "react";
import useSWRInfinite from "swr/infinite";
import {
  getGetMeNotificationsKey,
  getMeNotifications,
  postMeNotificationsByIdRead,
  useGetMeNotificationsUnreadCount,
  usePostMeNotificationsReadAll,
} from "@/app/(api)/generated";
import type {
  GetMeNotificationsParams,
  NotificationResponse,
  PageNotificationResponse,
} from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { apiErrorMessage } from "@/app/(components)/apiErrorMessage";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { NoticeList } from "./NoticeList";

const REFRESH_MS = 60_000;
const PAGE_SIZE = 20;

// The bell says its own errors (and the count fails in silence), so the
// portal's message for a failed read does not show every minute.
const quiet = () => {};

// The key of each page of the list; none while the panel has not been opened,
// nor past the last page.
const pageKey =
  (opened: boolean) =>
  (page: number, previous: PageNotificationResponse | null) =>
    opened && !previous?.last
      ? getGetMeNotificationsKey({ page, size: PAGE_SIZE })
      : null;

// A notice that arrives between two pages pushes the others down, so one can
// come in both: it is shown once.
const uniqueNotices = (pages: PageNotificationResponse[]) => [
  ...new Map(
    pages
      .flatMap((page) => page.content ?? [])
      .map((notice) => [notice.id, notice]),
  ).values(),
];

// Bell of the top bar with the notices the API keeps for the user (flag
// release_notifications; off, the bell is EventsBell). The count is asked every
// minute while the tab is visible; the list, when the menu opens.
export const NotificationsBell = () => {
  const alert = React.useContext(SnackbarContext);
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
  const [opened, setOpened] = React.useState(false);
  const titleRef = React.useRef<HTMLHeadingElement>(null);

  const unread = useGetMeNotificationsUnreadCount({
    swr: {
      refreshInterval: REFRESH_MS,
      refreshWhenHidden: false,
      onError: quiet,
    },
  });
  // Every page is asked again together: keeping an old one would skip the
  // notices pushed down to it, or leave it as unread.
  const list = useSWRInfinite(
    pageKey(opened),
    ([, params]: readonly [string, GetMeNotificationsParams?]) =>
      getMeNotifications(params),
    { revalidateAll: true, onError: quiet },
  );
  const readAll = usePostMeNotificationsReadAll();

  const count = unread.data?.count ?? 0;
  const pages = list.data;
  const notices = pages && uniqueNotices(pages);
  const failed = !notices && Boolean(list.error);
  // «Ver más» was pressed and its page is not here yet.
  const missing = Boolean(pages && pages.length < list.size);

  const open = (button: HTMLElement) => {
    setAnchorEl(button);
    setOpened(true);
    unread.mutate();
    list.mutate();
  };

  const markRead = async (id: string) => {
    try {
      // The badge drops at once and comes back if the API refuses.
      await unread.mutate(
        postMeNotificationsByIdRead(id).then(() => undefined),
        {
          optimisticData: { count: Math.max(count - 1, 0) },
          populateCache: false,
        },
      );
    } catch (error) {
      alert.showMessage(
        apiErrorMessage(error, "No se pudo marcar el aviso como leído"),
      );
    }
    await list.mutate();
  };

  // The button pressed goes away with its action; left without focus, Escape
  // would no longer close the panel.
  const keepFocus = () => titleRef.current?.focus();

  const retry = () => {
    keepFocus();
    list.mutate();
  };

  const markAllRead = async () => {
    keepFocus();
    try {
      await readAll.trigger();
    } catch (error) {
      alert.showMessage(
        apiErrorMessage(error, "No se pudieron marcar los avisos como leídos"),
      );
      return;
    }
    await Promise.all([unread.mutate(), list.mutate()]);
  };

  const openNotice = (notice: NotificationResponse) => {
    setAnchorEl(null);
    if (!notice.read && notice.id) void markRead(notice.id);
  };

  return (
    <>
      <IconButton
        id="notifications-bell-button"
        color="inherit"
        aria-label={count ? `Avisos: ${count} sin leer` : "Avisos"}
        aria-haspopup="dialog"
        aria-expanded={Boolean(anchorEl)}
        aria-controls={anchorEl ? "notifications-bell-panel" : undefined}
        onClick={(event) => open(event.currentTarget)}
      >
        <Badge badgeContent={count} color="error" max={9}>
          <NotificationsNoneIcon />
        </Badge>
      </IconButton>
      {/* Not a Menu: it also holds a heading and the loading and error states. */}
      <Popover
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{
          paper: {
            id: "notifications-bell-panel",
            role: "dialog",
            "aria-labelledby": "notifications-bell-title",
            sx: {
              width: 360,
              p: 1,
              // Its place is set when it opens, still short: leave room under
              // the top bar for when the list arrives.
              maxHeight: "calc(100% - 76px)",
              overscrollBehavior: "contain",
            },
          },
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            minHeight: 44,
            pl: 2,
          }}
        >
          <Typography
            id="notifications-bell-title"
            component="h2"
            ref={titleRef}
            tabIndex={-1}
            sx={{ fontWeight: 600 }}
          >
            Avisos
          </Typography>
          {count > 0 && (
            <Button onClick={markAllRead} loading={readAll.isMutating}>
              Marcar todo como leído
            </Button>
          )}
        </Box>
        {!notices && !failed && (
          <Box sx={{ display: "flex", justifyContent: "center", p: 2 }}>
            <CircularProgress size={24} aria-label="Cargando" />
          </Box>
        )}
        {failed && (
          <Box sx={{ px: 2, py: 1 }}>
            <Typography role="alert" variant="body2">
              No se pudieron cargar los avisos.
            </Typography>
            <Button onClick={retry} sx={{ mt: 1 }}>
              Reintentar
            </Button>
          </Box>
        )}
        {notices?.length === 0 && (
          <Typography
            variant="body2"
            sx={{ px: 2, py: 1.5, color: "text.secondary" }}
          >
            No tienes avisos
          </Typography>
        )}
        {notices && notices.length > 0 && (
          <NoticeList
            notices={notices}
            onOpen={openNotice}
            hasMore={pages?.at(-1)?.last === false}
            loadingMore={missing && list.isValidating}
            failedMore={missing && Boolean(list.error)}
            onMore={() => void list.setSize((pages?.length ?? 0) + 1)}
          />
        )}
      </Popover>
    </>
  );
};
