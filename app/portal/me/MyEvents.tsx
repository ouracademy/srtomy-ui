"use client";

import CalendarTodayOutlinedIcon from "@mui/icons-material/CalendarTodayOutlined";
import LoadingButton from "@mui/lab/LoadingButton";
import { Alert, Box, Button, Link, Typography } from "@mui/material";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import NextLink from "next/link";
import React from "react";
import type { MyEventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { EmptyState } from "@/app/(components)/EmptyState";
import { IconTile, ListCard, ListRow } from "@/app/(components)/ListCard";
import { QrImage } from "@/app/(components)/QrImage";
import { StatusTag } from "@/app/(components)/StatusTag";
import { sharedEventPath } from "@/app/(components)/eventSharing";

type MyEventsProps = Readonly<{
  events: MyEventResponse[];
  // Cancels the sign-up with its code; resolves when it was cancelled.
  onCancel: (cancelCode: string) => Promise<void>;
  // What shares the row with "Asistí" on a wide screen.
  beside?: React.ReactNode;
}>;

const details = (event: MyEventResponse) =>
  [
    event.isACourse ? "Curso" : "Evento",
    event.organizationName,
    event.parentTitle ? `Parte de «${event.parentTitle}»` : undefined,
    event.start
      ? format(event.start, "d 'de' MMMM yyyy", { locale: es })
      : undefined,
  ]
    .filter(Boolean)
    .join(" · ");

const ABOUT =
  "Aquí están los eventos y cursos donde tienes un lugar y a los que ya asististe.";

const EventsSection = ({
  title,
  about,
  children,
}: Readonly<{ title: string; about?: string; children: React.ReactNode }>) => (
  <Box component="section" sx={{ minWidth: 0 }}>
    <Box sx={{ mb: 1.5 }}>
      <Typography variant="h6" component="h2">
        {title}
      </Typography>
      {about && (
        <Typography variant="body2" sx={{ color: "text.secondary", mt: 0.5 }}>
          {about}
        </Typography>
      )}
    </Box>
    {children}
  </Box>
);

// "Mis eventos y cursos", in two plain lists. "Tengo lugar": where the user
// signed up (by their account or their verified email) and has not gone yet;
// they can show the ticket or give the place up. "Asistí": where they were
// marked as present. An event is in only one of them. What other people shared
// with them is a separate section ("Compartidos contigo").
export const MyEvents = ({ events, onCancel, beside }: MyEventsProps) => {
  const withPlace = events.filter(
    (event) => event.registered && !event.attended,
  );
  const attended = events.filter((event) => event.attended);

  return (
    <>
      {events.length === 0 && (
        <EventsSection title="Mis eventos y cursos" about={ABOUT}>
          <EmptyState title="Aún no te has inscrito ni has asistido a un evento o curso." />
        </EventsSection>
      )}
      {withPlace.length > 0 && (
        <EventsSection title="Tengo lugar" about={ABOUT}>
          <ListCard label="Tengo lugar">
            {withPlace.map((event) => (
              <PlaceItem key={event.slug} event={event} onCancel={onCancel} />
            ))}
          </ListCard>
        </EventsSection>
      )}
      <Box
        sx={{
          display: "grid",
          gap: { xs: 3.5, md: 2.5 },
          alignItems: "start",
          // With only one of the two it takes the whole width.
          gridTemplateColumns:
            "repeat(auto-fit, minmax(min(360px, 100%), 1fr))",
        }}
      >
        {beside}
        {attended.length > 0 && (
          <EventsSection
            title="Asistí"
            about={withPlace.length === 0 ? ABOUT : undefined}
          >
            <ListCard label="Asistí">
              {attended.map((event) => (
                <ListRow
                  key={event.slug}
                  href={sharedEventPath(event.slug ?? "")}
                  leading={
                    <IconTile>
                      <CalendarTodayOutlinedIcon />
                    </IconTile>
                  }
                  primary={event.title}
                  secondary={details(event)}
                  trailing={<StatusTag>Asististe</StatusTag>}
                />
              ))}
            </ListCard>
          </EventsSection>
        )}
      </Box>
    </>
  );
};

// An event where the user has a place: its ticket and a way to give it up.
const PlaceItem = ({
  event,
  onCancel,
}: Readonly<{
  event: MyEventResponse;
  onCancel: (cancelCode: string) => Promise<void>;
}>) => {
  const [showTicket, setShowTicket] = React.useState(false);
  const [asking, setAsking] = React.useState(false);
  const [cancelling, setCancelling] = React.useState(false);
  const confirmed = event.registrationStatus === "CONFIRMED";

  const cancel = async () => {
    setCancelling(true);
    try {
      await onCancel(event.cancelCode ?? "");
    } catch {
      // Already explained to the user.
    } finally {
      setCancelling(false);
      setAsking(false);
    }
  };

  const canShowTicket = confirmed && Boolean(event.ticketCode);
  const ticketOpen = showTicket && canShowTicket;
  const cancelButton = event.cancelCode && !asking && (
    <Button
      color="error"
      variant={ticketOpen ? "outlined" : "text"}
      aria-label={`Cancelar mi inscripción a ${event.title}`}
      onClick={() => setAsking(true)}
    >
      Cancelar inscripción
    </Button>
  );

  return (
    <Box component="li">
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 1.75,
          px: { xs: 1.75, sm: 2.5 },
          py: 1.5,
        }}
      >
        <IconTile>
          <CalendarTodayOutlinedIcon />
        </IconTile>
        {/* The link of the title stretches over the whole text. */}
        <Box sx={{ position: "relative", flex: "1 1 220px", minWidth: 0 }}>
          <Link
            component={NextLink}
            href={sharedEventPath(event.slug ?? "")}
            underline="hover"
            color="inherit"
            sx={{
              display: "block",
              fontWeight: 600,
              "&::after": { content: '""', position: "absolute", inset: 0 },
            }}
          >
            {event.title}
          </Link>
          <Typography variant="body2" sx={{ color: "text.secondary" }}>
            {[details(event), event.ticketName].filter(Boolean).join(" · ")}
          </Typography>
        </Box>
        {event.registrationStatus && (
          <StatusTag tone={confirmed ? "success" : "neutral"}>
            Confirmado
          </StatusTag>
        )}
        {canShowTicket && (
          <Button
            variant="outlined"
            aria-expanded={showTicket}
            aria-label={`${showTicket ? "Ocultar" : "Ver"} mi ticket de ${event.title}`}
            onClick={() => setShowTicket(!showTicket)}
          >
            {showTicket ? "Ocultar ticket" : "Ver mi ticket"}
          </Button>
        )}
        {!ticketOpen && cancelButton}
      </Box>
      {ticketOpen && (
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 3,
            px: { xs: 1.75, sm: 2.5 },
            py: 1.5,
            bgcolor: "mist",
            borderTop: 1,
            borderColor: "divider",
          }}
        >
          {/* A basis of its own: the QR shrinks to what holds it. */}
          <Box sx={{ flex: "0 1 180px" }}>
            <QrImage
              value={event.ticketCode ?? ""}
              label={`QR de mi ticket de ${event.title}`}
              size={180}
            />
          </Box>
          <Box sx={{ flex: "1 1 200px" }}>
            <Typography sx={{ fontWeight: 600, mb: 1.5 }}>
              Muéstralo al entrar.
            </Typography>
            {cancelButton}
          </Box>
        </Box>
      )}
      {asking && (
        <Alert
          severity="warning"
          sx={{ mx: { xs: 1.75, sm: 2.5 }, my: 1.5 }}
          action={
            <>
              <Button color="inherit" onClick={() => setAsking(false)}>
                No
              </Button>
              <LoadingButton
                color="inherit"
                loading={cancelling}
                onClick={cancel}
              >
                Sí, cancelar
              </LoadingButton>
            </>
          }
        >
          {event.parentTitle
            ? `Este sub-evento entra con tu inscripción a «${event.parentTitle}»: cancelarla te quita el lugar en todo el evento y sus sub-eventos. ¿Cancelar tu inscripción?`
            : `¿Cancelar tu inscripción a «${event.title}»? Tu lugar quedará libre.`}
        </Alert>
      )}
    </Box>
  );
};
