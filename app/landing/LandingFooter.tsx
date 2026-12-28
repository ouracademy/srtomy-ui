"use client";

import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import { ThemeProvider } from "@mui/material/styles";
import NextLink from "next/link";
import { reopenConsent } from "@/app/(components)/cookieConsentStorage";
import { palette } from "@/app/src/palette";
import { gutter } from "./Band";
import { BowTieIcon } from "./BowTieIcon";
import { brandName, contact, legalLinks } from "./content";
import { landingTheme } from "./theme";

const linkSx = {
  display: "inline-flex",
  alignItems: "center",
  minHeight: 24,
  color: "inherit",
  textDecorationColor: "currentColor",
};

// Client boundary of its own: the legal pages render it outside the landing's
// ThemeProvider, from server components.
export function LandingFooter() {
  return (
    <ThemeProvider theme={landingTheme}>
      <Box
        component="footer"
        sx={(theme) => ({
          fontFamily: theme.typography.fontFamily,
          bgcolor: palette.night,
          color: palette.nightSoft,
          px: gutter,
          py: 5,
        })}
      >
        <Box
          sx={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            gap: "24px 32px",
            fontSize: 14,
          }}
        >
          <Box
            sx={{
              display: "flex",
              alignItems: "flex-start",
              gap: 1.25,
              color: palette.paper,
              fontWeight: 600,
            }}
          >
            <BowTieIcon sx={{ width: 30, height: 15, mt: "3px" }} />
            <span>© {brandName}</span>
          </Box>
          <Box
            sx={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "flex-start",
              gap: "24px 48px",
            }}
          >
            <Box
              component="nav"
              aria-label="Legal"
              sx={{
                display: "flex",
                flexWrap: "wrap",
                gap: "8px 24px",
                alignContent: "start",
              }}
            >
              {legalLinks.map(({ href, text }) => (
                <Link key={href} component={NextLink} href={href} sx={linkSx}>
                  {text}
                </Link>
              ))}
              {/* A button, not a link: it shows the cookie banner again and goes nowhere. */}
              <Link
                component="button"
                type="button"
                onClick={reopenConsent}
                sx={{ ...linkSx, font: "inherit" }}
              >
                Cookies
              </Link>
            </Box>
            <Box component="section" aria-labelledby="footer-contact-title">
              <Typography
                id="footer-contact-title"
                component="h2"
                sx={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: palette.paper,
                  mb: 0.5,
                }}
              >
                CONTACTO
              </Typography>
              <Box sx={{ display: "grid", gap: 0.5 }}>
                <Link href={`mailto:${contact.email}`} sx={linkSx}>
                  {contact.email}
                </Link>
                <Link
                  href={`tel:+${contact.whatsappNumber}`}
                  sx={linkSx}
                  aria-label={`Consultas al ${contact.phone}`}
                >
                  Consultas al: {contact.phone}
                </Link>
              </Box>
            </Box>
          </Box>
        </Box>
      </Box>
    </ThemeProvider>
  );
}
