import CheckIcon from "@mui/icons-material/Check";
import RemoveIcon from "@mui/icons-material/Remove";
import {
  Box,
  Card,
  Chip,
  LinearProgress,
  Stack,
  Typography,
} from "@mui/material";
import type {
  BillingResponse,
  FeatureResponse,
  PlanResponse,
} from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { formatPrice } from "@/app/(components)/formatPrice";
import { visuallyHidden } from "@/app/(components)/visuallyHidden";
import { PageHeader } from "@/app/(components)/PageHeader";
import { StatStrip, type Stat } from "@/app/(components)/StatStrip";
import {
  formatLimit,
  formatReminders,
  formatUsage,
  usagePercent,
  type Unit,
} from "./billingFormat";
import { IconLine } from "./IconLine";
import { planActions } from "./planActions";
import { PlanFeatureLines, UsableFeatures } from "./PlanFeatures";
import { PlanPayment, type Payment } from "./PlanPayment";
import { TrialNotice } from "./TrialNotice";

// What the church uses of one thing its plan counts, with a bar when there is a
// maximum.
const usageStat = (
  label: string,
  what: Unit,
  used: number,
  max: number | undefined,
): Stat => ({
  label,
  value: used,
  note: (
    <>
      {formatUsage(used, max, what)}
      {max != null && (
        <LinearProgress
          aria-label={label}
          variant="determinate"
          value={usagePercent(used, max)}
          // 0 used of 0 is a plan without it, nothing to warn about.
          color={used > 0 && used >= max ? "warning" : "primary"}
          sx={{ mt: 1, height: 8, borderRadius: 4 }}
        />
      )}
    </>
  ),
});

// The two quotas that start from zero every month. One the API sends no limit
// for is left out: these have no «Sin límite», a plan without them has 0.
const monthlyStats = ({
  aiMessages,
  maxAiMessages,
  whatsappReminders,
  maxWhatsappReminders,
}: BillingResponse): Stat[] => [
  ...(maxAiMessages == null
    ? []
    : [
        usageStat(
          "Mensajes del asistente este mes",
          "mensajes",
          aiMessages ?? 0,
          maxAiMessages,
        ),
      ]),
  ...(maxWhatsappReminders == null
    ? []
    : [
        usageStat(
          "Recordatorios por WhatsApp este mes",
          "recordatorios",
          whatsappReminders ?? 0,
          maxWhatsappReminders,
        ),
      ]),
];

// Only a monthly price of 0 is free: a plan without price (null in the API)
// shows none, never «Gratis» nor «S/ 0».
const PlanPrice = ({
  plan: { monthlyPrice, yearlyPrice },
  currency,
  current,
}: Readonly<{
  plan: PlanResponse;
  currency: string;
  current: boolean;
}>) => {
  if (monthlyPrice == null) return null;
  const bigSx = {
    fontSize: 42,
    lineHeight: 1.1,
    fontWeight: 600,
    letterSpacing: "-0.03em",
  };
  if (monthlyPrice === 0) return <Typography sx={bigSx}>Gratis</Typography>;
  const mutedColor = current ? "night.soft" : "text.secondary";
  return (
    <Box>
      <Typography sx={{ color: mutedColor }}>
        <Box
          component="span"
          sx={{
            ...bigSx,
            // The figure stands out from «al mes» on either card.
            color: current ? "background.paper" : "text.primary",
            whiteSpace: "nowrap",
          }}
        >
          {formatPrice(monthlyPrice, currency)}
        </Box>{" "}
        al mes
      </Typography>
      {yearlyPrice != null && (
        <Typography variant="body2" sx={{ color: mutedColor }}>
          {formatPrice(yearlyPrice, currency)} al año
        </Typography>
      )}
    </Box>
  );
};

const PlanCard = ({
  plan,
  features,
  currency,
  current,
  children,
}: Readonly<{
  plan: PlanResponse;
  features: readonly FeatureResponse[];
  currency: string;
  current: boolean;
  // How to pay it, at the foot of the card.
  children?: React.ReactNode;
}>) => {
  // The plan the church is on is the dark card.
  return (
    <Card
      component="article"
      sx={{
        p: 3,
        display: "flex",
        flexDirection: "column",
        gap: 2.5,
        ...(current && {
          bgcolor: "night.main",
          color: "background.paper",
          borderColor: "night.main",
        }),
      }}
    >
      <Stack
        direction="row"
        sx={{ alignItems: "center", justifyContent: "space-between", gap: 1 }}
      >
        <Typography component="h3" variant="h6" sx={{ fontSize: 20 }}>
          {plan.name}
        </Typography>
        {current && <Chip size="small" color="secondary" label="Tu plan" />}
      </Stack>
      <PlanPrice plan={plan} currency={currency} current={current} />
      <Box
        component="ul"
        sx={{
          listStyle: "none",
          m: 0,
          p: 0,
          display: "flex",
          flexDirection: "column",
          gap: 1.25,
        }}
      >
        {[
          { text: formatLimit(plan.maxPeople ?? undefined, "personas") },
          { text: formatLimit(plan.maxLocations ?? undefined, "sedes") },
          {
            text: formatReminders(plan.whatsappReminders ?? undefined),
            // A dash, not a tick: it must not read as a benefit.
            Icon: plan.whatsappReminders === 0 ? RemoveIcon : undefined,
          },
        ]
          .filter(({ text }) => text !== undefined)
          .map(({ text, Icon = CheckIcon }) => (
            <IconLine
              key={text}
              icon={Icon}
              color={current ? "secondary.main" : "inherit"}
            >
              {text}
            </IconLine>
          ))}
        <PlanFeatureLines
          features={features}
          includedFeatures={plan.includedFeatures}
          current={current}
        />
      </Box>
      {children}
    </Card>
  );
};

// «Plan y pagos» of a church: the plan it is on (and, during the
// trial, how long it has left), what it uses against the limits of that plan,
// the paid features it may use, and the three plans to compare. Every number,
// price and feature is what srtomy-api answered. With `payment`, each paid plan
// also offers to pay it: the view does not call the API.
export const BillingView = ({
  billing,
  payment,
  notice,
}: Readonly<{
  billing: BillingResponse;
  // Only for whoever manages the payments of the church.
  payment?: Payment;
  // What the page has to say above everything.
  notice?: React.ReactNode;
}>) => {
  // Shown in the order of the API, which sends them from the cheapest to the
  // most expensive: the portal does not sort them.
  const plans = billing.plans ?? [];
  const current = plans.find((plan) => plan.plan === billing.plan);
  const currency = billing.currency ?? "PEN";
  // A feature the API gives no name to cannot be written, here or on a plan.
  const features = (billing.features ?? []).filter(({ name }) => name);
  const monthly = monthlyStats(billing);

  return (
    <Box>
      <PageHeader
        title="Plan y pagos"
        subtitle="El plan es de toda la iglesia."
      />
      <Stack spacing={3}>
        {notice}
        {billing.status === "TRIAL" && (
          <TrialNotice
            planName={current?.name}
            daysLeft={billing.daysLeft}
            endsOn={billing.endsOn}
            next={
              billing.nextPlanStartsOn
                ? {
                    planName: plans.find(
                      (plan) => plan.plan === billing.nextPlan,
                    )?.name,
                    startsOn: billing.nextPlanStartsOn,
                  }
                : undefined
            }
          />
        )}
        <Stack
          component="section"
          spacing={2}
          // The hidden heading adds no space of its own.
          useFlexGap
          aria-labelledby="current-plan"
        >
          <Box component="h2" id="current-plan" sx={visuallyHidden}>
            Tu plan actual
          </Box>
          <StatStrip
            stats={[
              { label: "Tu plan", value: current?.name ?? billing.plan },
              usageStat(
                "Personas",
                "personas",
                billing.people ?? 0,
                billing.maxPeople ?? undefined,
              ),
              usageStat(
                "Sedes",
                "sedes",
                billing.locations ?? 0,
                billing.maxLocations ?? undefined,
              ),
            ]}
          />
          {monthly.length > 0 && <StatStrip stats={monthly} />}
        </Stack>
        <UsableFeatures features={features} />
        <Typography component="h2" variant="h6" sx={{ fontSize: 22 }}>
          Los planes
        </Typography>
        <Box
          sx={{
            display: "grid",
            gap: 2.5,
            gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" },
          }}
        >
          {plans.map((plan) => (
            <PlanCard
              key={plan.plan}
              plan={plan}
              features={features}
              currency={currency}
              current={plan.plan === billing.plan}
            >
              {payment && (
                <PlanPayment
                  actions={planActions(billing, plan)}
                  planName={plan.name}
                  completeName={
                    plans.find((each) => each.plan === "COMPLETE")?.name
                  }
                  payment={payment}
                  current={plan.plan === billing.plan}
                />
              )}
            </PlanCard>
          ))}
        </Box>
      </Stack>
    </Box>
  );
};
