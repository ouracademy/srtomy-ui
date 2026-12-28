import SearchIcon from "@mui/icons-material/Search";
import { InputAdornment, TextField } from "@mui/material";
import type { SxProps, Theme } from "@mui/material/styles";

type SearchFieldProps = Readonly<{
  // The accessible name, and the placeholder unless another is given.
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  sx?: SxProps<Theme>;
}>;

export const SearchField = ({
  label,
  value,
  onChange,
  placeholder = label,
  sx,
}: SearchFieldProps) => (
  <TextField
    fullWidth
    value={value}
    placeholder={placeholder}
    onChange={(event) => onChange(event.target.value)}
    sx={sx}
    slotProps={{
      htmlInput: { "aria-label": label },
      input: {
        startAdornment: (
          <InputAdornment position="start">
            <SearchIcon aria-hidden="true" />
          </InputAdornment>
        ),
        sx: { height: 46 },
      },
    }}
  />
);
