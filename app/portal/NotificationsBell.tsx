"use client";

import NotificationsNoneIcon from "@mui/icons-material/NotificationsNone";
import {
  Badge,
  Box,
  Button,
  CircularProgress,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Popover,
  Typography,
} from "@mui/material";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import NextLink from "next/link";
import * as React from "react";
import {
  postMeNotificationsByIdRead,
  useGetMeNotifications,
  useGetMeNotificationsUnreadCount,
  usePostMeNotificationsReadAll,
} from "@/app/(api)/generated";
import type {
  NotificationResponse,
  Target,
} from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { apiErrorMessage } from "@/app/(components)/apiErrorMessage";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { StatusTag } from "@/app/(components)/StatusTag";

const REFRESH_MS = 60_000;

// The bell says its own errors (and the count fails in silence), so the
// portal's message for a failed read does not show every minute.
const quiet = () => {};

// The screen a notice is about. None when the node was deleted or when the API
// names a screen this version does not know.
const targetPath = (target?: Target | null) => {
  if (!target?.organizationId) return undefined;
  const node = `/portal/${target.organizationId}`;
  if (target.screen === "ORGANIZATION") return node;
  if (target.screen === "PERSON" && target.personId) {
    return `${node}/person/${target.personId}`;
  }
  return undefined;
};

type NoticeItemProps = Readonly<{
  notice: NotificationResponse;
  onOpen: () => void;
}>;

const NoticeItem = ({ notice, onOpen }: NoticeItemProps) => {
  const href = targetPath(notice.target);
  return (
    <ListItem disablePadding>
      <ListItemButton
        {...(href ? { component: NextLink, href } : {})}
        onClick={onOpen}
        sx={{ alignItems: "flex-start", gap: 2, borderRadius: "8px" }}
      >
        <ListItemText
          primary={notice.title}
          slotProps={{ secondary: { component: "div" } }}
          secondary={
            <>
              <Box sx={{ color: "text.primary" }}>{notice.text}</Box>
              {notice.createdAt &&
                format(notice.createdAt, "d 'de' MMMM yyyy", { locale: es })}
            </>
          }
        />
        {!notice.read && <StatusTag tone="brand">Nuevo</StatusTag>}
      </ListItemButton>
    </ListItem>
  );
};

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
  const list = useGetMeNotifications(undefined, {
    swr: { enabled: opened, onError: quiet },
  });
  const readAll = usePostMeNotificationsReadAll();

  const count = unread.data?.count ?? 0;
  const notices = list.data?.content;
  const failed = !notices && Boolean(list.error);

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
            sx: { width: 360, p: 1 },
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
          <List disablePadding aria-labelledby="notifications-bell-title">
            {notices.map((notice) => (
              <NoticeItem
                key={notice.id}
                notice={notice}
                onOpen={() => openNotice(notice)}
              />
            ))}
          </List>
        )}
      </Popover>
    </>
  );
};
