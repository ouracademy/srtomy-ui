import { useAuth0 } from "@auth0/auth0-react";
import Box from "@mui/material/Box";
import NextLink from "next/link";
import { palette } from "@/app/src/palette";
import { gutter } from "./Band";
import { BowTieIcon } from "./BowTieIcon";
import { brandName } from "./content";
import { LinkButton } from "./LinkButton";

// A phone keeps only what gets the person in; the rest is further down.
const onWide = { display: { xs: "none", md: "inline-flex" } } as const;

export function LandingHeader() {
  const { isAuthenticated, isLoading } = useAuth0();

  return (
    <Box
      component="header"
      sx={{
        px: gutter,
        py: 2,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: 1.5,
      }}
    >
      <Box
        component={NextLink}
        href="/"
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1.25,
          minHeight: 44,
          color: palette.ink,
          textDecoration: "none",
          fontSize: 18,
          fontWeight: 600,
        }}
      >
        <BowTieIcon sx={{ width: 34, height: 17 }} />
        {brandName}
      </Box>
      <Box
        component="nav"
        aria-label="Principal"
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1,
          flexWrap: "wrap",
        }}
      >
        {/* From the root: the legal pages share this header. */}
        <LinkButton href="/#funciones" color="inherit" sx={onWide}>
          Funciones
        </LinkButton>
        <LinkButton href="/#precios" color="inherit" sx={onWide}>
          Precios
        </LinkButton>
        {!isLoading &&
          (isAuthenticated ? (
            <LinkButton href="/portal" variant="contained">
              Ir al portal
            </LinkButton>
          ) : (
            <>
              <LinkButton href="/portal" color="inherit">
                Iniciar sesión
              </LinkButton>
              <LinkButton href="/portal" variant="contained" sx={onWide}>
                Empezar gratis
              </LinkButton>
            </>
          ))}
      </Box>
    </Box>
  );
}
