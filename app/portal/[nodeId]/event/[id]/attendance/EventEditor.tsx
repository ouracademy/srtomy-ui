"use client";

import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { FormProvider } from "react-hook-form-mui";
import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { SaveButton } from "@/app/(components)/SaveButton";
import { EMAIL_NOTICE } from "./eventChange";
import { useEventEditor } from "./useEventEditor";

// What a part of the screen can ask to be focused when the edit mode starts.
export type EditorField = "name" | "address" | "speakers" | "description";

export type EventEditorState = Readonly<{
  editing: boolean;
  // Enters the edit mode, with the focus on a field (the name by default).
  start: (field?: EditorField) => void;
  // Cancel and save, for the header of a wide screen. On a narrow one they are
  // in the bar at the bottom, so this is null.
  actions: ReactNode;
}>;

type EventEditorProps = Readonly<{
  nodeId: string;
  eventId: string;
  event: EventResponse;
  // The event was saved: read it again. The edit mode stays until it is done,
  // so the old values do not show again for a moment.
  onSaved: () => void | Promise<void>;
  children: (editor: EventEditorState) => ReactNode;
}>;

// The edit mode of the event screen: the screen itself becomes the form. It
// owns the one form (`useEventEditor`) that the parts of the screen share, the
// bar at the bottom with the note about the emails and, on a narrow screen,
// the buttons, and the question before losing what was changed.
export const EventEditor = ({
  nodeId,
  eventId,
  event,
  onSaved,
  children,
}: EventEditorProps) => {
  const wide = useMediaQuery(useTheme().breakpoints.up("md"));
  const [editing, setEditing] = useState(false);
  // Where the focus goes when the fields appear.
  const [focus, setFocus] = useState<EditorField>("name");
  // Cancelling asks before discarding; so does following a link of the app.
  const [asking, setAsking] = useState(false);
  const [leavingTo, setLeavingTo] = useState<string | null>(null);
  const router = useRouter();

  const { form, initial, hasUnsavedChanges, submitting, submit, confirmation } =
    useEventEditor({
      nodeId,
      eventId,
      event,
      close: () => setEditing(false),
      saved: async () => {
        try {
          await onSaved();
        } catch {
          // The event is saved; the screen shows it when it is read again.
        }
        setEditing(false);
      },
    });

  // The focus goes where the person asked, once the fields are on the screen.
  // The place and the speakers are lists whose input may not take it from the
  // form, so it is also given by id.
  useEffect(() => {
    if (!editing) return;
    form.setFocus(focus);
    if (focus === "address" || focus === "speakers") {
      document.getElementById(`event-${focus}`)?.focus();
    }
  }, [editing, focus, form]);

  // Closing the tab or reloading would lose the changes, and so would following
  // a link of the app (the browser does not warn about those). The back button
  // of the browser is not covered.
  useEffect(() => {
    if (!editing) return;
    const warn = (leaving: BeforeUnloadEvent) => {
      if (hasUnsavedChanges()) leaving.preventDefault();
    };
    const intercept = (click: MouseEvent) => {
      const link =
        click.target instanceof Element
          ? click.target.closest("a[href]")
          : null;
      if (
        !(link instanceof HTMLAnchorElement) ||
        click.defaultPrevented ||
        click.button !== 0 ||
        click.metaKey ||
        click.ctrlKey ||
        click.shiftKey ||
        click.altKey ||
        link.target === "_blank" ||
        link.hasAttribute("download")
      ) {
        return;
      }
      const to = new URL(link.href, window.location.href);
      const sameScreen =
        to.pathname === window.location.pathname &&
        to.search === window.location.search;
      if (to.origin !== window.location.origin || sameScreen) return;
      if (!hasUnsavedChanges()) return;
      click.preventDefault();
      click.stopPropagation();
      setLeavingTo(to.pathname + to.search + to.hash);
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", intercept, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", intercept, true);
    };
  }, [editing, hasUnsavedChanges]);

  const start = (field: EditorField = "name") => {
    form.reset(initial);
    setFocus(field);
    setEditing(true);
  };

  const discard = () => {
    form.reset(initial);
    setAsking(false);
    setEditing(false);
  };

  const keepEditing = () => {
    setAsking(false);
    setLeavingTo(null);
  };

  const leave = () => {
    discard();
    if (leavingTo) router.push(leavingTo);
    setLeavingTo(null);
  };

  const cancel = () => (hasUnsavedChanges() ? setAsking(true) : discard());

  const buttons = (
    <>
      <Button
        onClick={cancel}
        disabled={submitting}
        sx={{ height: 44, borderRadius: 3 }}
      >
        Cancelar
      </Button>
      <SaveButton name="Guardar" loading={submitting} onClick={submit} />
    </>
  );

  return (
    <FormProvider {...form}>
      {children({
        editing,
        start,
        actions: editing && wide ? buttons : null,
      })}
      {editing && (
        <Box
          sx={{
            position: "sticky",
            bottom: 0,
            zIndex: 2,
            mt: 3,
            p: 1.5,
            display: "flex",
            flexDirection: "column",
            gap: 1.5,
            bgcolor: "background.paper",
            borderTop: 1,
            borderColor: "divider",
          }}
        >
          <Alert severity="info" role="note" sx={{ borderRadius: 3 }}>
            Estás editando. {EMAIL_NOTICE}
          </Alert>
          {!wide && (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 1,
              }}
            >
              {buttons}
            </Box>
          )}
        </Box>
      )}
      <Dialog open={asking || leavingTo !== null} onClose={keepEditing}>
        <DialogTitle>¿Descartar los cambios?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Tienes cambios sin guardar. Si sales, se pierden.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={keepEditing}>Seguir editando</Button>
          <Button color="error" onClick={leave}>
            Descartar
          </Button>
        </DialogActions>
      </Dialog>
      {confirmation}
    </FormProvider>
  );
};
