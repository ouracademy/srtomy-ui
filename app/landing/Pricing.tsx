import Check from "@mui/icons-material/Check";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import { palette } from "@/app/src/palette";
import { Band, BandTitle } from "./Band";
import type { PlansResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { contact, type Plan } from "./content";
import { formatPrice, plansFromCatalog, pricingIntro } from "./planCatalog";
import { LinkButton } from "./LinkButton";

function PlanCard({ plan }: Readonly<{ plan: Plan }>) {
  const {
    name,
    tagline,
    price,
    currency,
    yearlyPrice,
    features,
    cta,
    href,
    highlighted,
  } = plan;
  const mutedColor = highlighted ? palette.nightSoft : palette.inkSoft;
  return (
    <Box
      component="article"
      sx={{
        display: "flex",
        flexDirection: "column",
        borderRadius: "16px",
        p: 3.25,
        border: "1px solid",
        ...(highlighted
          ? {
              bgcolor: palette.night,
              borderColor: palette.night,
              color: palette.paper,
            }
          : { bgcolor: palette.surface, borderColor: palette.line }),
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 1,
        }}
      >
        <Typography component="h3" sx={{ fontSize: 20, fontWeight: 600 }}>
          {name}
        </Typography>
        {highlighted && (
          <Chip size="small" color="secondary" label="Recomendado" />
        )}
      </Box>
      <Typography sx={{ mt: 0.5, fontSize: 14, color: mutedColor }}>
        {tagline}
      </Typography>
      <Box sx={{ mt: 2.5, display: "flex", alignItems: "baseline", gap: 1 }}>
        <Typography
          component="span"
          sx={{
            fontSize: 42,
            fontWeight: 600,
            letterSpacing: "-0.03em",
            lineHeight: 1.1,
            whiteSpace: "nowrap",
          }}
        >
          {formatPrice(price, currency)}
        </Typography>
        <Typography component="span" sx={{ color: mutedColor }}>
          al mes
        </Typography>
      </Box>
      {/* Its room is kept so the lists of the cards start level. */}
      <Box sx={{ minHeight: 22, fontSize: 14, color: mutedColor }}>
        {yearlyPrice !== undefined && (
          <Typography variant="body2">
            {formatPrice(yearlyPrice, currency)} al año
          </Typography>
        )}
      </Box>
      <Box
        component="ul"
        sx={{
          listStyle: "none",
          m: 0,
          mt: 2.5,
          p: 0,
          flex: 1,
          display: "flex",
          flexDirection: "column",
          gap: 1.25,
        }}
      >
        {features.map((feature) => (
          <Box
            component="li"
            key={feature}
            sx={{ display: "flex", gap: 1.25, alignItems: "flex-start" }}
          >
            <Check
              aria-hidden="true"
              fontSize="small"
              sx={{
                mt: "2px",
                color: highlighted ? palette.yellow : palette.ink,
              }}
            />
            {feature}
          </Box>
        ))}
      </Box>
      <LinkButton
        href={href}
        variant={highlighted ? "contained" : "outlined"}
        color={highlighted ? "secondary" : "inherit"}
        sx={{ mt: 2.5 }}
      >
        {cta}
      </LinkButton>
    </Box>
  );
}

/**
 * `catalog` is the plans of srtomy-api, read by the server page. Without it
 * (the API did not answer) no price is invented: the section says so.
 */
export function Pricing({ catalog }: Readonly<{ catalog?: PlansResponse }>) {
  const plans = catalog ? plansFromCatalog(catalog) : [];
  const intro = catalog
    ? pricingIntro(catalog)
    : "No pudimos cargar los precios en este momento. Vuelve a intentarlo en unos minutos.";
  return (
    <Band id="precios" sx={{ bgcolor: palette.mist }}>
      <BandTitle>Empieza gratis. Paga cuando tu iglesia crezca</BandTitle>
      <Typography
        sx={{
          mt: 2.25,
          maxWidth: 620,
          fontSize: { xs: 17, md: 19 },
          color: palette.inkSoft,
        }}
      >
        {intro}
      </Typography>
      {plans.length > 0 && (
        <Box
          sx={{
            mt: 5.5,
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(min(290px, 100%), 1fr))",
            gap: 2.5,
            alignItems: "stretch",
          }}
        >
          {plans.map((plan) => (
            <PlanCard key={plan.name} plan={plan} />
          ))}
        </Box>
      )}
      <Typography sx={{ mt: 3, color: palette.inkSoft }}>
        ¿Necesitas algo distinto? Escríbenos a{" "}
        <Link href={`mailto:${contact.email}`} color="inherit">
          {contact.email}
        </Link>{" "}
        y armamos un plan a tu medida.
      </Typography>
    </Band>
  );
}
