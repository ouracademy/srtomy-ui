import AutoAwesomeOutlinedIcon from "@mui/icons-material/AutoAwesomeOutlined";
import Box from "@mui/material/Box";
import type { ReactNode } from "react";
import { palette } from "@/app/src/palette";
import { BowTieIcon } from "./BowTieIcon";
import { brandName } from "./content";

// Pictures of the portal's home drawn with boxes. Everything in them is made
// up, and they are decorative: hidden from assistive technology.

const menu = [
  "Inicio",
  "Personas",
  "Grupos y ministerios",
  "Eventos y cursos",
  "Directorio",
] as const;

const pending = [
  { title: "1 invitación no salió", detail: "El correo falló" },
  { title: "1 invitación vencida", detail: "Reenvíala" },
] as const;

const figures = [
  { value: "248", label: "Total de personas" },
  { value: "31", label: "Visitantes" },
  { value: "64", label: "Asistentes" },
  { value: "153", label: "Miembros" },
] as const;

const cardSx = {
  border: `1px solid ${palette.line}`,
  borderRadius: "1em",
  overflow: "hidden",
} as const;

function Pill({
  children,
  primary,
}: Readonly<{ children: ReactNode; primary?: boolean }>) {
  return (
    <Box
      component="span"
      sx={{
        px: "1.1em",
        py: "0.6em",
        borderRadius: "0.6em",
        textAlign: "center",
        fontWeight: 600,
        bgcolor: primary ? palette.yellow : palette.nightRaised,
        color: primary ? palette.ink : palette.paper,
      }}
    >
      {children}
    </Box>
  );
}

function TodayCard({ stacked }: Readonly<{ stacked?: boolean }>) {
  return (
    <Box
      sx={{
        bgcolor: palette.night,
        color: palette.paper,
        borderRadius: "1em",
        p: "1.25em",
      }}
    >
      <Box sx={{ fontSize: "0.85em", color: palette.nightSoft }}>
        Hoy, 10:00 a 12:00
      </Box>
      <Box
        sx={{
          mt: "0.3em",
          fontSize: "1.9em",
          fontWeight: 600,
          lineHeight: 1.1,
        }}
      >
        Servicio dominical
      </Box>
      <Box sx={{ mt: "0.4em", fontSize: "0.85em", color: palette.nightSoft }}>
        Auditorio principal · Con Pedro Salas
      </Box>
      <Box
        sx={{
          mt: "1.4em",
          display: "flex",
          flexDirection: stacked ? "column" : "row",
          gap: "0.6em",
          fontSize: "0.85em",
        }}
      >
        <Pill primary>Tomar asistencia</Pill>
        <Pill>Ver evento</Pill>
      </Box>
    </Box>
  );
}

function PendingCard() {
  return (
    <Box sx={cardSx}>
      <Box sx={{ px: "1em", py: "0.8em", fontWeight: 600 }}>
        Te falta resolver
      </Box>
      {pending.map(({ title, detail }) => (
        <Box
          key={title}
          sx={{
            px: "1em",
            py: "0.7em",
            borderTop: `1px solid ${palette.line}`,
          }}
        >
          <Box sx={{ fontWeight: 600, fontSize: "0.9em" }}>{title}</Box>
          <Box sx={{ fontSize: "0.85em", color: palette.inkSoft }}>
            {detail}
          </Box>
        </Box>
      ))}
    </Box>
  );
}

const greeting = (
  <>
    <Box sx={{ fontSize: "0.9em", color: palette.inkSoft }}>
      Domingo 27 de diciembre
    </Box>
    <Box sx={{ fontSize: "1.6em", fontWeight: 600, lineHeight: 1.2 }}>
      Hola, Marta. Hoy hay evento.
    </Box>
  </>
);

// The desktop portal. Its sizes are in `em` of a font that follows the width of
// the frame, so it shrinks whole, like a screenshot.
export function ProductPreview() {
  return (
    <Box
      aria-hidden="true"
      sx={{
        containerType: "inline-size",
        borderRadius: "20px 20px 0 0",
        border: `1px solid ${palette.lineStrong}`,
        borderBottom: 0,
        overflow: "hidden",
        bgcolor: palette.paper,
        color: palette.ink,
      }}
    >
      <Box
        sx={{
          display: "flex",
          fontSize: "1.38cqw",
          height: "40em",
          overflow: "hidden",
          lineHeight: 1.4,
        }}
      >
        <Box
          sx={{
            width: "14.5em",
            flex: "none",
            bgcolor: palette.night,
            color: palette.nightSoft,
            p: "1em",
          }}
        >
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: "0.6em",
              color: palette.paper,
              fontWeight: 600,
            }}
          >
            <BowTieIcon sx={{ width: "2em", height: "1em" }} />
            {brandName}
          </Box>
          <Box
            sx={{
              mt: "1.2em",
              mb: "0.8em",
              p: "0.7em",
              borderRadius: "0.7em",
              bgcolor: palette.nightRaised,
              color: palette.paper,
            }}
          >
            Sede Central
            <Box sx={{ fontSize: "0.85em", color: palette.nightSoft }}>
              Iglesia Monte Claro
            </Box>
          </Box>
          {menu.map((item, index) => (
            <Box
              key={item}
              sx={{
                p: "0.6em 0.7em",
                borderRadius: "0.6em",
                ...(index === 0 && {
                  bgcolor: palette.nightRaised,
                  color: palette.paper,
                }),
              }}
            >
              {item}
            </Box>
          ))}
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              px: "2em",
              py: "0.7em",
              borderBottom: `1px solid ${palette.line}`,
              fontSize: "0.9em",
            }}
          >
            Sede Central · Inicio
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: "0.5em",
                px: "1em",
                py: "0.4em",
                borderRadius: "0.6em",
                border: `1px solid ${palette.lineStrong}`,
                fontWeight: 600,
              }}
            >
              <AutoAwesomeOutlinedIcon sx={{ fontSize: "1.2em" }} />
              Asistente
            </Box>
          </Box>
          <Box sx={{ p: "1.5em 2em" }}>
            {greeting}
            <Box
              sx={{
                mt: "1.2em",
                display: "grid",
                gridTemplateColumns: "1.25fr 1fr",
                gap: "1em",
                alignItems: "start",
              }}
            >
              <TodayCard />
              <PendingCard />
            </Box>
            <Box sx={{ mt: "1.5em", mb: "0.8em", fontWeight: 600 }}>
              Tu gente ahora
            </Box>
            <Box
              sx={{
                ...cardSx,
                display: "grid",
                gridTemplateColumns: "repeat(4, 1fr)",
              }}
            >
              {figures.map(({ value, label }) => (
                <Box key={label} sx={{ p: "1em" }}>
                  <Box sx={{ fontSize: "1.9em", fontWeight: 600 }}>{value}</Box>
                  <Box sx={{ fontSize: "0.85em", color: palette.inkSoft }}>
                    {label}
                  </Box>
                </Box>
              ))}
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

// The same home on a phone.
export function PhonePreview() {
  return (
    <Box
      aria-hidden="true"
      sx={{
        width: "100%",
        maxWidth: 340,
        height: 560,
        mx: "auto",
        overflow: "hidden",
        borderRadius: "36px",
        border: `8px solid ${palette.nightLine}`,
        bgcolor: palette.paper,
        color: palette.ink,
        fontSize: 15,
        lineHeight: 1.4,
      }}
    >
      <Box sx={{ px: 2, py: 1.75, borderBottom: `1px solid ${palette.line}` }}>
        <Box sx={{ fontWeight: 600 }}>Sede Central</Box>
      </Box>
      <Box sx={{ p: 2, display: "flex", flexDirection: "column", gap: 1.5 }}>
        <Box>{greeting}</Box>
        <TodayCard stacked />
        <PendingCard />
      </Box>
    </Box>
  );
}
