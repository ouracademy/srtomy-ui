import {
  Box,
  Card,
  CardContent,
  Chip,
  LinearProgress,
  Stack,
  Typography,
} from "@mui/material";
import type { BillingResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { formatPrice } from "@/app/(components)/formatPrice";
import { formatLimit, formatUsage } from "./billingFormat";

type Usage = Readonly<{
  label: string;
  what: "personas" | "sedes";
  used: number;
  max: number | undefined;
}>;

const UsageRow = ({ label, what, used, max }: Usage) => (
  <Box>
    <Typography variant="body2">{formatUsage(used, max, what)}</Typography>
    {max != null && (
      <LinearProgress
        aria-label={label}
        variant="determinate"
        value={Math.min(100, Math.round((used / max) * 100))}
        color={used >= max ? "warning" : "primary"}
        sx={{ mt: 0.5, height: 8, borderRadius: 4 }}
      />
    )}
  </Box>
);

// «Plan y pagos» of a church, read only: the plan it is on, what it uses
// against the limits of that plan, and the three plans to compare. Every number
// and price is what srtomy-api answered.
export const BillingView = ({
  billing,
}: Readonly<{ billing: BillingResponse }>) => {
  const plans = billing.plans ?? [];
  const current = plans.find((plan) => plan.plan === billing.plan);
  const currency = billing.currency ?? "PEN";

  return (
    <Stack spacing={3} sx={{ maxWidth: 960 }}>
      <Typography component="h1" variant="h5">
        Plan y pagos
      </Typography>

      <Card variant="outlined">
        <CardContent>
          <Stack spacing={2}>
            <Typography component="h2" variant="h6">
              Tu plan actual: {current?.name ?? billing.plan}
            </Typography>
            <UsageRow
              label="Personas"
              what="personas"
              used={billing.people ?? 0}
              max={billing.maxPeople ?? undefined}
            />
            <UsageRow
              label="Sedes"
              what="sedes"
              used={billing.locations ?? 0}
              max={billing.maxLocations ?? undefined}
            />
          </Stack>
        </CardContent>
      </Card>

      <Typography component="h2" variant="h6">
        Los planes
      </Typography>
      <Box
        sx={{
          display: "grid",
          gap: 2,
          gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" },
        }}
      >
        {plans.map((plan) => (
          <Card
            key={plan.plan}
            component="article"
            variant="outlined"
            sx={{
              borderColor:
                plan.plan === billing.plan ? "primary.main" : undefined,
              borderWidth: plan.plan === billing.plan ? 2 : 1,
            }}
          >
            <CardContent>
              <Stack spacing={1}>
                <Stack direction="row" sx={{ alignItems: "center", gap: 1 }}>
                  <Typography component="h3" variant="h6">
                    {plan.name}
                  </Typography>
                  {plan.plan === billing.plan && (
                    <Chip size="small" color="primary" label="Tu plan" />
                  )}
                </Stack>
                {plan.monthlyPrice ? (
                  <>
                    <Typography>
                      {formatPrice(plan.monthlyPrice, currency)} al mes
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {formatPrice(plan.yearlyPrice ?? 0, currency)} al año
                    </Typography>
                  </>
                ) : (
                  <Typography>Gratis</Typography>
                )}
                <Typography variant="body2">
                  {formatLimit(plan.maxPeople ?? undefined, "personas")}
                </Typography>
                <Typography variant="body2">
                  {formatLimit(plan.maxLocations ?? undefined, "sedes")}
                </Typography>
              </Stack>
            </CardContent>
          </Card>
        ))}
      </Box>
    </Stack>
  );
};
