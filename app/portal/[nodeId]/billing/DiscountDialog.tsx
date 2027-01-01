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
  const { checkout } = confirmation;
  const named = (code: string) =>
    billing.plans?.find(({ plan }) => plan === code)?.name;
  const currency = checkout.currency ?? billing.currency ?? "PEN";
  const discount = checkout.discount ?? 0;
  // Only a cheaper paid plan gives a discount, and that is Básico.
  const unused = named("BASIC");
  const rows: [string, string][] = [];
  const label = unused
    ? `Descuento por los días de ${unused} sin usar`
    : "Descuento por los días sin usar";
  rows.push([label, `− ${formatPrice(discount, currency)}`]);
  // The price is the total plus the discount, both from the checkout, so the
  // three always add up.
  if (checkout.amount != null) {
    const price = Math.round((checkout.amount + discount) * 100) / 100;
    rows.unshift(["Precio", formatPrice(price, currency)]);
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
