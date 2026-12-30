import CheckIcon from "@mui/icons-material/Check";
import CloseIcon from "@mui/icons-material/Close";
import { Box, Card, Typography } from "@mui/material";
import type {
  FeatureResponse,
  PlanResponse,
} from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { IconLine } from "./IconLine";

// One paid feature, in or out: an icon to scan and the words that say it, so it
// never depends on the color. `current` is the dark card of the church's plan.
const FeatureLine = ({
  name,
  included,
  current = false,
}: Readonly<{ name?: string; included: boolean; current?: boolean }>) => {
  const mutedColor = current ? "night.soft" : "text.secondary";
  const iconColor = current ? "secondary.main" : "inherit";
  return (
    <IconLine
      icon={included ? CheckIcon : CloseIcon}
      color={included ? iconColor : mutedColor}
    >
      <Box>
        <Box component="span" sx={{ display: "block" }}>
          {name}
        </Box>
        <Typography
          component="span"
          variant="body2"
          sx={{ display: "block", color: mutedColor }}
        >
          {included ? "Incluida" : "No incluida"}
        </Typography>
      </Box>
    </IconLine>
  );
};

// The lines of a plan's card: every feature, marked with whether that plan
// includes it. A key of the plan that is not among `features` is left out.
export const PlanFeatureLines = ({
  features,
  includedFeatures,
  current,
}: Readonly<{
  features: readonly FeatureResponse[];
  includedFeatures: PlanResponse["includedFeatures"];
  current: boolean;
}>) =>
  features.map(({ feature, name }) => (
    <FeatureLine
      key={feature}
      name={name}
      // `??` and not a default value: it also covers a null from the API.
      included={feature != null && (includedFeatures ?? []).includes(feature)}
      current={current}
    />
  ));

// What the church may use today, which during the trial is not the same as what
// the card of its plan includes.
export const UsableFeatures = ({
  features,
}: Readonly<{ features: readonly FeatureResponse[] }>) => {
  if (features.length === 0) return null;
  return (
    <Card component="section" aria-labelledby="usable-features" sx={{ p: 3 }}>
      <Typography
        component="h2"
        id="usable-features"
        variant="h6"
        sx={{ fontSize: 22, mb: 2 }}
      >
        Tu iglesia puede usar
      </Typography>
      <Box
        component="ul"
        sx={{
          listStyle: "none",
          m: 0,
          p: 0,
          display: "grid",
          gap: 2,
          gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" },
        }}
      >
        {features.map(({ feature, name, included }) => (
          <FeatureLine key={feature} name={name} included={included === true} />
        ))}
      </Box>
    </Card>
  );
};
