import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { palette } from "@/app/src/palette";
import { Band, gutter } from "./Band";
import { LinkButton } from "./LinkButton";
import { ProductPreview } from "./ProductPreview";

export function Hero() {
  return (
    <>
      <Band sx={{ pt: { xs: 4, md: 9 }, pb: { xs: 6, md: 8 } }}>
        <Typography sx={{ mb: 2, fontWeight: 600, color: palette.inkSoft }}>
          Software para iglesias
        </Typography>
        <Typography
          component="h1"
          sx={{
            maxWidth: "13ch",
            fontSize: { xs: 52, md: 88 },
            fontWeight: 600,
            lineHeight: 0.98,
            letterSpacing: "-0.05em",
          }}
        >
          Administra tu iglesia en un solo lugar
        </Typography>
        <Typography
          sx={{
            mt: 3.5,
            maxWidth: "36em",
            fontSize: { xs: 18, md: 21 },
            lineHeight: 1.45,
            color: palette.inkSoft,
          }}
        >
          Registro de personas, sedes, grupos y ministerios, y eventos y cursos
          con asistencia en minutos desde el celular.
        </Typography>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5, mt: 4 }}>
          <LinkButton
            href="/portal"
            size="large"
            variant="contained"
            color="secondary"
          >
            Empezar gratis
          </LinkButton>
          <LinkButton
            href="#precios"
            size="large"
            variant="outlined"
            color="inherit"
          >
            Ver precios
          </LinkButton>
        </Box>
        <Typography sx={{ mt: 2, fontSize: 14, color: palette.inkSoft }}>
          Funciona en el navegador de tu celular o tu computadora. No instalas
          nada.
        </Typography>
      </Band>
      {/* The picture starts on white and ends on the dark band below it. */}
      <Box
        sx={{
          px: gutter,
          background: `linear-gradient(${palette.paper} 0 34%, ${palette.night} 34%)`,
        }}
      >
        <ProductPreview />
      </Box>
    </>
  );
}
