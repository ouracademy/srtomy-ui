"use client";

import ContentCopyOutlinedIcon from "@mui/icons-material/ContentCopyOutlined";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import { Box, Button, Paper, Stack, Typography } from "@mui/material";
import React from "react";
import type {
  LinkCodeResponse,
  WhatsAppLinkResponse,
} from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { filledButtonSx } from "@/app/(components)/buttonStyles";
import { DialogDeleteConfirmation } from "@/app/(components)/DialogDeleteConfirmation";
import { StatusTag } from "@/app/(components)/StatusTag";
import { linkMessage, minutesLeft, waMeUrl } from "./whatsappLink";

type MyWhatsAppCardProps = Readonly<{
  link: WhatsAppLinkResponse;
  // Asks for a new code (the previous one stops working). Undefined when it
  // could not be made: the screen has already said why.
  onRequestCode: () => Promise<LinkCodeResponse | undefined>;
  onUnlink: () => Promise<void>;
  // Only so a test can fix the clock; the screen uses the real one.
  now?: () => Date;
}>;

// Links the person's own WhatsApp to their account. The person asks for a code
// here and sends it from their WhatsApp to the number of the church: that
// proves the account and the number are theirs, so the assistant can act with
// everything their account can do.
export const MyWhatsAppCard = ({
  link,
  onRequestCode,
  onUnlink,
  now = () => new Date(),
}: MyWhatsAppCardProps) => {
  const [code, setCode] = React.useState<LinkCodeResponse | null>(null);
  const [asking, setAsking] = React.useState(false);
  const [confirmingCut, setConfirmingCut] = React.useState(false);
  const [copied, setCopied] = React.useState(false);

  const ask = async () => {
    setAsking(true);
    try {
      const asked = await onRequestCode();
      if (asked) {
        setCode(asked);
        setCopied(false);
      }
    } finally {
      setAsking(false);
    }
  };

  const copy = async () => {
    if (!code?.code) return;
    await navigator.clipboard.writeText(linkMessage(code.code));
    setCopied(true);
  };

  const open = code?.code ? waMeUrl(code.displayNumber, code.code) : undefined;

  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
      <Stack spacing={2}>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <Typography component="h2" variant="h6">
            Mi WhatsApp
          </Typography>
          <StatusTag tone={link.linked ? "success" : "neutral"}>
            {link.linked ? "Vinculado" : "Sin vincular"}
          </StatusTag>
        </Stack>

        {link.linked ? (
          <Typography sx={{ maxWidth: "66ch" }}>
            Tu número <strong>{link.maskedPhone}</strong> está vinculado a tu
            cuenta. El asistente puede ayudarte con lo que tu cuenta permite y
            te pedirá confirmar antes de cambiar algo.
          </Typography>
        ) : (
          <Typography sx={{ color: "text.secondary", maxWidth: "66ch" }}>
            Sin vincular, el asistente te atiende como a cualquier miembro. Si
            vinculas tu WhatsApp podrá ayudarte con todo lo que tu cuenta
            permite. Se hace una sola vez.
          </Typography>
        )}

        {code?.code && (
          <Box
            role="alert"
            sx={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 2,
              p: 2,
              borderRadius: "14px",
              bgcolor: "mist",
            }}
          >
            <Box sx={{ flex: "1 1 240px", minWidth: 0 }}>
              <Typography variant="body2">
                Envía este mensaje desde tu WhatsApp
                {code.displayNumber ? ` al ${code.displayNumber}` : ""}:
              </Typography>
              <Typography
                component="code"
                sx={{
                  display: "block",
                  fontSize: 24,
                  fontWeight: 700,
                  overflowWrap: "anywhere",
                }}
              >
                {linkMessage(code.code)}
              </Typography>
              <Typography variant="body2" sx={{ color: "text.secondary" }}>
                Vale {minutesLeft(code.expiresAt, now())} minutos y solo se usa
                una vez.
              </Typography>
            </Box>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
              <Button
                variant="outlined"
                startIcon={<ContentCopyOutlinedIcon />}
                onClick={copy}
              >
                {copied ? "Copiado" : "Copiar mensaje"}
              </Button>
              {open && (
                <Button
                  component="a"
                  href={open}
                  target="_blank"
                  rel="noopener noreferrer"
                  startIcon={<WhatsAppIcon />}
                >
                  Abrir WhatsApp
                </Button>
              )}
            </Box>
          </Box>
        )}

        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
          <Button loading={asking} onClick={ask} sx={filledButtonSx("primary")}>
            {link.linked ? "Vincular otro número" : "Obtener código"}
          </Button>
          {link.linked && (
            <Button
              color="error"
              variant="outlined"
              onClick={() => setConfirmingCut(true)}
            >
              Desvincular
            </Button>
          )}
        </Box>
      </Stack>

      <DialogDeleteConfirmation
        open={confirmingCut}
        title="¿Desvincular tu WhatsApp?"
        message="El asistente volverá a atenderte como a cualquier miembro. Puedes vincularlo otra vez cuando quieras."
        confirmLabel="Desvincular"
        close={() => setConfirmingCut(false)}
        onDelete={async () => {
          await onUnlink();
          setConfirmingCut(false);
        }}
      />
    </Paper>
  );
};
