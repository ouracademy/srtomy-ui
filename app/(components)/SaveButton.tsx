import AddIcon from "@mui/icons-material/Add";
import Button from "@mui/material/Button";
import { filledButtonSx } from "./buttonStyles";

type SaveButtonProps = Readonly<{
  name: string;
  // True while the API call runs: shows a spinner and blocks a second click.
  loading?: boolean;
  // Shows the standard "+" icon: use it on buttons that add something.
  add?: boolean;
  onClick?: () => void;
}>;

export const SaveButton = ({
  name,
  loading = false,
  add = false,
  onClick,
}: SaveButtonProps) => {
  return (
    <Button
      type="submit"
      loading={loading}
      startIcon={add ? <AddIcon /> : undefined}
      sx={{
        ...filledButtonSx("primary"),
        padding: "10px 40px",
        fontSize: "12px",
      }}
      onClick={onClick}
    >
      {name}
    </Button>
  );
};
