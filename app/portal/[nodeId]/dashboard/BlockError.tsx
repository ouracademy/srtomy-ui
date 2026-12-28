import { Alert, Button } from "@mui/material";

// A block of the home that failed says so by itself, without taking the page.
export const BlockError = ({
  message,
  onRetry,
}: Readonly<{ message: string; onRetry: () => void }>) => (
  <Alert
    severity="error"
    action={
      <Button color="inherit" onClick={onRetry}>
        Reintentar
      </Button>
    }
  >
    {message}
  </Alert>
);
