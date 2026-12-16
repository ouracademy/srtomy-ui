"use client";
import Button from "@mui/material/Button";
import Link from "@mui/material/Link";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { GoogleTagManager } from "@next/third-parties/google";
import NextLink from "next/link";
import React from "react";
import {
  type ConsentChoice,
  isConsentReopened,
  readConsent,
  saveConsent,
  subscribeConsent,
} from "./cookieConsentStorage";

const GTM_ID = "GTM-KHZ22MM9";

// The server knows no choice: it renders neither the banner nor the tag, and the browser decides.
const UNKNOWN = "unknown";
const serverSnapshot = () => UNKNOWN;
const neverReopened = () => false;

const choices: ReadonlyArray<{ choice: ConsentChoice; label: string }> = [
  { choice: "accepted", label: "Aceptar" },
  { choice: "rejected", label: "Rechazar" },
];

/**
 * Loads Google Tag Manager only after the visitor accepts, and asks with a small banner that
 * does not block the page. Both answers weigh the same: one look, one press (AGENTS.md, «Privacy»).
 */
export function CookieConsent() {
  const choice = React.useSyncExternalStore(
    subscribeConsent,
    readConsent,
    serverSnapshot,
  );
  const reopened = React.useSyncExternalStore(
    subscribeConsent,
    isConsentReopened,
    neverReopened,
  );
  const bannerRef = React.useRef<HTMLElement>(null);

  // Whoever reopens it from the footer lands on it; a first visit does not move the focus.
  React.useEffect(() => {
    if (reopened) bannerRef.current?.focus();
  }, [reopened]);

  const showBanner = choice === null || reopened;

  return (
    <>
      {choice === "accepted" && <GoogleTagManager gtmId={GTM_ID} />}
      {showBanner && (
        <Paper
          ref={bannerRef}
          component="section"
          aria-label="Aviso de cookies"
          tabIndex={-1}
          elevation={6}
          // Sticky, not fixed: it is the last thing in <body>, so it stays in sight while the page
          // scrolls and, at the very end, sits below the footer instead of covering it.
          sx={(theme) => ({
            position: "sticky",
            bottom: 16,
            zIndex: theme.zIndex.snackbar,
            width: "calc(100% - 32px)",
            maxWidth: 560,
            mx: "auto",
            mb: 2,
            p: 2,
          })}
        >
          <Typography variant="body2">
            Usamos cookies de medición para saber cómo se usa el sitio y
            mejorarlo, solo si lo aceptas. Lee la{" "}
            <Link component={NextLink} href="/privacy-policy">
              Política de privacidad
            </Link>
            .
          </Typography>
          <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}>
            {choices.map(({ choice: option, label }) => (
              <Button
                key={option}
                variant="contained"
                disableElevation
                onClick={() => saveConsent(option)}
                sx={{ flex: 1 }}
              >
                {label}
              </Button>
            ))}
          </Stack>
        </Paper>
      )}
    </>
  );
}
