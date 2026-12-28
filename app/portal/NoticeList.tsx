"use client";

import {
  Box,
  Button,
  CircularProgress,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Typography,
} from "@mui/material";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import NextLink from "next/link";
import * as React from "react";
import type {
  NotificationResponse,
  Target,
} from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { StatusTag } from "@/app/(components)/StatusTag";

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

type NoticeListProps = Readonly<{
  notices: NotificationResponse[];
  onOpen: (notice: NotificationResponse) => void;
  hasMore: boolean;
  loadingMore: boolean;
  failedMore: boolean;
  onMore: () => void;
}>;

// The notices shown so far and «Ver más», which adds the next page below them.
export const NoticeList = ({
  notices,
  onOpen,
  hasMore,
  loadingMore,
  failedMore,
  onMore,
}: NoticeListProps) => {
  const listRef = React.useRef<HTMLUListElement>(null);
  // The last one shown when «Ver más» was pressed.
  const awaited = React.useRef<string | null>(null);

  // The focus goes to the first one added below it: the reader continues from
  // there, and it is not lost when the button goes away with the last page. By
  // id, not position: a notice that arrived meanwhile pushes the others down.
  React.useEffect(() => {
    if (awaited.current === null) return;
    const next =
      notices.findIndex((notice) => notice.id === awaited.current) + 1;
    if (next === 0 || next >= notices.length) return;
    awaited.current = null;
    listRef.current
      ?.querySelectorAll<HTMLElement>("a, [role=button]")
      [next]?.focus();
  }, [notices]);

  const more = () => {
    // Not `disabled` while it asks, which would drop the focus.
    if (loadingMore) return;
    awaited.current = notices.at(-1)?.id ?? null;
    onMore();
  };

  return (
    <>
      <List
        ref={listRef}
        disablePadding
        aria-labelledby="notifications-bell-title"
      >
        {notices.map((notice) => (
          <NoticeItem
            key={notice.id}
            notice={notice}
            onOpen={() => onOpen(notice)}
          />
        ))}
      </List>
      {failedMore && !loadingMore && (
        <Typography role="alert" variant="body2" sx={{ px: 2, pt: 1 }}>
          No se pudieron cargar más avisos.
        </Typography>
      )}
      {hasMore && (
        <Button
          fullWidth
          onClick={more}
          aria-disabled={loadingMore}
          startIcon={
            loadingMore && (
              <CircularProgress size={16} color="inherit" aria-hidden="true" />
            )
          }
          sx={{ mt: 0.5 }}
        >
          Ver más
        </Button>
      )}
    </>
  );
};
