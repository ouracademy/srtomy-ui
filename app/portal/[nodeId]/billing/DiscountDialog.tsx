import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from "@mui/material";
import type { BillingResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { filledButtonSx } from "@/app/(components)/buttonStyles";
import { formatPrice } from "@/app/(components)/formatPrice";
import type { Confirmation } from "./useCheckout";

// What the change of plan costs with the discount, before leaving to pay. The
// three amounts are the ones of the API.
export const DiscountDialog = ({
  billing,
  confirmation,
  onConfirm,
  onCancel,
}: Readonly<{
  billing: BillingResponse;
  confirmation: Confirmation | undefined;
  onConfirm: () => void;
  onCancel: () => void;
}>) => {
  if (!confirmation) return null;
  const { choice, checkout } = confirmation;
  const named = (code: string) =>
    billing.plans?.find(({ plan }) => plan === code)?.name;
  const chosen = billing.plans?.find(({ plan }) => plan === choice.plan);
  const price =
    choice.months === 12 ? chosen?.yearlyPrice : chosen?.monthlyPrice;
  const currency = checkout.currency ?? billing.currency ?? "PEN";
  // Only a cheaper paid plan gives a discount, and that is Básico.
  const unused = named("BASIC");
  const rows: [string, string][] = [];
  if (price != null) rows.push(["Precio", formatPrice(price, currency)]);
  rows.push([
    unused
      ? `Descuento por los días de ${unused} sin usar`
      : "Descuento por los días sin usar",
    `− ${formatPrice(checkout.discount ?? 0, currency)}`,
  ]);
  if (checkout.amount != null) {
    rows.push(["Total a pagar", formatPrice(checkout.amount, currency)]);
  }

  return (
    <Dialog
      open
      onClose={onCancel}
      maxWidth="xs"
      fullWidth
      aria-labelledby="discount-title"
    >
      <DialogTitle id="discount-title">Tu pago tiene un descuento</DialogTitle>
      <DialogContent>
        <Box component="dl" sx={{ m: 0 }}>
          {rows.map(([term, amount]) => (
            <Box
              key={term}
              sx={{
                display: "flex",
                justifyContent: "space-between",
                gap: 2,
                py: 0.75,
                "&:last-of-type": { fontWeight: 600 },
              }}
            >
              <dt>{term}</dt>
              <Box component="dd" sx={{ m: 0, whiteSpace: "nowrap" }}>
                {amount}
              </Box>
            </Box>
          ))}
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onCancel}>Cancelar</Button>
        <Button sx={filledButtonSx("primary")} onClick={onConfirm}>
          Ir a pagar
        </Button>
      </DialogActions>
    </Dialog>
  );
};
