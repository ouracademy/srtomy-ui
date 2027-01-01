"use client";

import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import {
  Alert,
  AlertTitle,
  Box,
  Button,
  Link,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import React from "react";
import type {
  ProvisionTemplatesResponse,
  WhatsAppConnectionResponse,
} from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { filledButtonSx } from "@/app/(components)/buttonStyles";
import { DialogDeleteConfirmation } from "@/app/(components)/DialogDeleteConfirmation";
import { StatusTag } from "@/app/(components)/StatusTag";
import {
  connectionLabels,
  disconnectNotice,
  unlinkGuideUrl,
  unlinkSteps,
} from "./whatsappLink";

type ChurchWhatsAppCardProps = Readonly<{
  connection: WhatsAppConnectionResponse;
  // At the only location of a church, for who cannot edit the church: its
  // screen leads back here, so nothing sends them there or asks them to connect.
  managedByChurch?: boolean;
  // Asks for the link and sends the pastor to Kapso to finish connecting.
  onConnect: () => Promise<void>;
  onDisconnect: () => Promise<void>;
  // Pauses or resumes the assistant; the number stays connected.
  onSetAgentPaused: (paused: boolean) => Promise<void>;
  // Sends the message templates to Meta for review. Undefined when it could
  // not be done: the screen has already said why.
  onSubmitTemplates: () => Promise<ProvisionTemplatesResponse | undefined>;
}>;

// A block of the card: what it is about at the left and its button at the
// right, under it on a phone.
const rowSx = {
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 2,
  p: { xs: 2, sm: 2.5 },
  borderTop: 1,
  borderColor: "divider",
} as const;
const rowTextSx = { flex: "1 1 320px", minWidth: 0 } as const;
const noteSx = { color: "text.secondary", mt: 0.5, maxWidth: "60ch" } as const;

// The WhatsApp of the church: whether it is connected, and the way to connect
// or cut it. Whoever holds org.update on the church sees it; the API checks.
export const ChurchWhatsAppCard = ({
  connection,
  managedByChurch = false,
  onConnect,
  onDisconnect,
  onSetAgentPaused,
  onSubmitTemplates,
}: ChurchWhatsAppCardProps) => {
  const [changingPause, setChangingPause] = React.useState(false);
  const [connecting, setConnecting] = React.useState(false);
  const [confirmingCut, setConfirmingCut] = React.useState(false);
  const [submittingTemplates, setSubmittingTemplates] = React.useState(false);
  const [templates, setTemplates] =
    React.useState<ProvisionTemplatesResponse | null>(null);

  const status = connection.status ?? "NOT_CONNECTED";
  const state = connectionLabels[status];
  const connected = status === "CONNECTED";
  const paused = connected && connection.agentPaused === true;
  const lostNotice =
    status === "DISCONNECTED"
      ? disconnectNotice(connection.disconnectReason)
      : undefined;

  const connect = async () => {
    setConnecting(true);
    try {
      await onConnect();
    } finally {
      setConnecting(false);
    }
  };

  const setPaused = async (paused: boolean) => {
    setChangingPause(true);
    try {
      await onSetAgentPaused(paused);
    } finally {
      setChangingPause(false);
    }
  };

  const submitTemplates = async () => {
    setSubmittingTemplates(true);
    try {
      const submitted = await onSubmitTemplates();
      if (submitted) setTemplates(submitted);
    } finally {
      setSubmittingTemplates(false);
    }
  };

  const ownNumber = connected && !connection.inherited;

  return (
    <Paper variant="outlined" sx={{ overflow: "hidden" }}>
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 2.25,
          p: { xs: 2.25, sm: 3 },
          bgcolor: "night.main",
          color: "primary.contrastText",
        }}
      >
        <Box
          aria-hidden="true"
          sx={{
            width: 56,
            height: 56,
            flexShrink: 0,
            borderRadius: "16px",
            bgcolor: "night.raised",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <WhatsAppIcon fontSize="large" />
        </Box>
        <Box sx={{ flex: "1 1 220px", minWidth: 0 }}>
          <Typography component="h2" sx={{ color: "night.soft" }}>
            WhatsApp de la iglesia
          </Typography>
          {connected && (
            <Typography sx={{ fontSize: 26, fontWeight: 600 }}>
              {connection.displayNumber ?? "(sin número visible)"}
            </Typography>
          )}
        </Box>
        <StatusTag tone={state.tone}>{state.label}</StatusTag>
        {paused && connection.inherited && (
          <StatusTag tone="warning">Asistente en pausa</StatusTag>
        )}
      </Box>

      {connected && connection.inherited && (
        <Box sx={rowSx}>
          <Typography>
            Es el número de la iglesia: esta sede lo usa.{" "}
            {managedByChurch
              ? "Lo gestiona quien administra la iglesia."
              : "Para desconectarlo o enviar las plantillas, entra a la iglesia."}
          </Typography>
        </Box>
      )}

      {!connected && managedByChurch && (
        <Typography sx={{ p: { xs: 2, sm: 2.5 }, color: "text.secondary" }}>
          {status === "DISCONNECTED" &&
            "El número quedó desconectado: el asistente no responde ni envía avisos. "}
          El WhatsApp de la iglesia lo gestiona quien administra la iglesia.
        </Typography>
      )}

      {!connected && !managedByChurch && (
        <Stack spacing={2} sx={{ p: { xs: 2, sm: 2.5 } }}>
          {lostNotice && <Alert severity="warning">{lostNotice}</Alert>}

          {status === "DISCONNECTED" &&
            connection.disconnectReason === "PASTOR" && (
              <Alert severity="info">
                <AlertTitle>
                  WhatsApp quedó desconectado de Sr. Tommy
                </AlertTitle>
                El asistente ya no responde ni envía avisos. Para desconectarlo
                por completo, hazlo también en el celular de la iglesia (Meta no
                deja que Sr. Tommy lo quite por ti):
                <ol>
                  {unlinkSteps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
                No es necesario para dejar de usar el asistente, pero sí si más
                adelante quieres usar otro proveedor o falla al volver a
                conectar.{" "}
                <Link href={unlinkGuideUrl} target="_blank" rel="noreferrer">
                  Guía de Kapso para desconectarlo
                </Link>
              </Alert>
            )}

          <Typography sx={{ color: "text.secondary" }}>
            Conecta el WhatsApp de la iglesia para que el asistente responda a
            los miembros y para enviarles avisos. El celular de la iglesia sigue
            funcionando con la app WhatsApp Business (no sirve el WhatsApp
            personal). Hazlo desde una computadora y con el celular a la mano:
            Meta muestra un código QR que se escanea desde la app. Toma unos
            cinco minutos.
          </Typography>

          {!connection.inherited && (
            <>
              <Alert severity="info">
                Meta cobra los mensajes de WhatsApp directamente a la iglesia,
                con su propia tarjeta y en la moneda de su cuenta. Los primeros
                1.000 mensajes de respuesta de cada mes son gratis. Para los
                avisos con plantilla (como el recordatorio de un evento), Meta
                pide tener un método de pago en la cuenta de WhatsApp Business
                de la iglesia (Meta Billing Hub).
              </Alert>
              <div>
                <Button
                  loading={connecting}
                  onClick={connect}
                  sx={filledButtonSx("primary")}
                >
                  Conectar WhatsApp
                </Button>
              </div>
            </>
          )}
        </Stack>
      )}

      {ownNumber && (
        <>
          <Box sx={rowSx}>
            <Box sx={rowTextSx}>
              <Box
                sx={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: 1,
                }}
              >
                <Typography component="h3" sx={{ fontWeight: 600 }}>
                  Asistente
                </Typography>
                <StatusTag tone={paused ? "warning" : "success"}>
                  {paused ? "En pausa" : "Respondiendo"}
                </StatusTag>
              </Box>
              <Typography variant="body2" sx={noteSx}>
                {paused
                  ? "El asistente está en pausa: no responde a nadie. El número sigue conectado, así que la iglesia puede contestar a mano desde la app WhatsApp Business. Los recordatorios de eventos siguen saliendo y quien escribe STOP sigue dejando de recibirlos."
                  : "Si quieres contestar tú a los miembros por un tiempo, pausa el asistente. El número sigue conectado y puedes reanudarlo cuando quieras."}
              </Typography>
            </Box>
            <Button
              variant={paused ? "contained" : "outlined"}
              loading={changingPause}
              onClick={() => setPaused(!paused)}
            >
              {paused ? "Reanudar asistente" : "Pausar asistente"}
            </Button>
          </Box>

          <Box sx={rowSx}>
            <Box sx={rowTextSx}>
              <Typography component="h3" sx={{ fontWeight: 600 }}>
                Plantillas de mensajes
              </Typography>
              <Typography variant="body2" sx={noteSx}>
                WhatsApp solo deja que la iglesia escriba primero con mensajes
                aprobados por Meta, como el recordatorio de un evento. Envíalos
                una vez para que los revise (suele tomar hasta un día).
                Repetirlo no hace daño.
              </Typography>
            </Box>
            <Button
              variant="outlined"
              loading={submittingTemplates}
              onClick={submitTemplates}
            >
              Enviar plantillas a Meta
            </Button>
            {templates?.templates?.map((template) => (
              <Alert
                key={template.name}
                severity={template.submitted ? "success" : "warning"}
                sx={{ flexBasis: "100%" }}
              >
                {template.submitted
                  ? `«${template.name}» enviada a Meta para su revisión.`
                  : `«${template.name}» no se envió: ${template.detail ?? "Meta la rechazó"}`}
              </Alert>
            ))}
          </Box>

          <Box sx={rowSx}>
            <Typography variant="body2" sx={{ ...rowTextSx, ...noteSx, mt: 0 }}>
              Si desconectas el número, el asistente deja de responder y los
              avisos pendientes no salen.
            </Typography>
            <Button
              color="error"
              variant="outlined"
              onClick={() => setConfirmingCut(true)}
            >
              Desconectar
            </Button>
          </Box>
        </>
      )}

      <DialogDeleteConfirmation
        open={confirmingCut}
        title="¿Desconectar el WhatsApp de la iglesia?"
        message="El asistente dejará de responder y los avisos pendientes no saldrán. El número se retira de Sr. Tommy y de Kapso. Si solo quieres contestar tú por un tiempo, usa «Pausar asistente»: es más simple y se deshace. Podrás conectarlo de nuevo cuando quieras."
        confirmLabel="Desconectar"
        close={() => setConfirmingCut(false)}
        onDelete={async () => {
          await onDisconnect();
          setConfirmingCut(false);
        }}
      />
    </Paper>
  );
};
