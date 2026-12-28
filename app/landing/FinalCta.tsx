import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import WhatsApp from "@mui/icons-material/WhatsApp";
import { brandName, contact, whatsappLink } from "./content";
import { LinkButton } from "./LinkButton";
import { palette } from "@/app/src/palette";
import { Band, BandTitle } from "./Band";

export function FinalCta() {
  return (
    <Band id="contacto" sx={{ bgcolor: palette.yellow, color: palette.ink }}>
      <BandTitle>Prueba {brandName} con tu iglesia</BandTitle>
      <Typography sx={{ mt: 2.25, maxWidth: 560, fontSize: 19 }}>
        Crea tu iglesia gratis y empieza a tomar asistencia hoy mismo.
      </Typography>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5, mt: 4 }}>
        <LinkButton href="/portal" size="large" variant="contained">
          Empezar gratis
        </LinkButton>
        <LinkButton
          href={whatsappLink()}
          size="large"
          variant="outlined"
          color="inherit"
          startIcon={<WhatsApp />}
          sx={{ "&&": { borderColor: palette.ink } }}
        >
          Escríbenos por WhatsApp
        </LinkButton>
      </Box>
      <Typography sx={{ mt: 3.5, fontSize: 15 }}>
        <Link href={`mailto:${contact.email}`} color="inherit">
          {contact.email}
        </Link>
        {" · Consultas al "}
        <Link href={`tel:+${contact.whatsappNumber}`} color="inherit">
          {contact.phone}
        </Link>
      </Typography>
    </Band>
  );
}
