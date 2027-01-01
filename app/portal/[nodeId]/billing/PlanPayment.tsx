import { Button, Stack, Typography } from "@mui/material";
import { formatDay } from "./billingFormat";
import type { PayChoice, PlanActions } from "./planActions";

export type Payment = Readonly<{
  // The button that is creating a payment: it spins and the others wait.
  paying: PayChoice | undefined;
  onPay: (choice: PayChoice) => void;
}>;

// MUI greys out a blocked button for a light background: on the dark card the
// button and its spinner would not be seen.
const onDarkCard = {
  "&.Mui-disabled": {
    bgcolor: "rgba(255, 255, 255, 0.14)",
    borderColor: "rgba(255, 255, 255, 0.32)",
  },
  "&.Mui-disabled:not(.MuiButton-loading)": { color: "background.paper" },
  "& .MuiButton-loadingIndicator": { color: "background.paper" },
};

// The buttons at the foot of the card of a plan.
export const PlanPayment = ({
  actions,
  planName,
  completeName,
  payment: { paying, onPay },
  current,
}: Readonly<{
  actions: PlanActions;
  planName?: string;
  completeName?: string;
  payment: Payment;
  // On the dark card the buttons change color to be read.
  current: boolean;
}>) => {
  if (actions.kind === "none") return null;
  if (actions.kind === "blocked") {
    return (
      <Typography variant="body2" sx={{ mt: "auto" }}>
        Podrás pagar {planName} cuando termine {completeName}, el{" "}
        {formatDay(actions.lastDay)}
      </Typography>
    );
  }
  const color = current ? "secondary" : "primary";
  return (
    <Stack spacing={1} sx={{ mt: "auto" }}>
      {actions.options.map(({ plan, months, label }) => (
        <Button
          key={months}
          fullWidth
          color={color}
          variant={months === 1 ? "contained" : "outlined"}
          loading={paying?.plan === plan && paying.months === months}
          disabled={paying !== undefined}
          onClick={() => onPay({ plan, months })}
          sx={current ? onDarkCard : undefined}
        >
          {label}
        </Button>
      ))}
    </Stack>
  );
};
