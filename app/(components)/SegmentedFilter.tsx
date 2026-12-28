import { ToggleButton, ToggleButtonGroup } from "@mui/material";

type SegmentedFilterProps<T extends string> = Readonly<{
  // Names the group for screen readers.
  label: string;
  value: T;
  options: readonly Readonly<{ value: T; label: string }>[];
  onChange: (value: T) => void;
}>;

// One choice among a few, as a row of pressed buttons that scrolls sideways
// when it does not fit.
export const SegmentedFilter = <T extends string>({
  label,
  value,
  options,
  onChange,
}: SegmentedFilterProps<T>) => (
  <ToggleButtonGroup
    exclusive
    aria-label={label}
    value={value}
    onChange={(_, next: T | null) => {
      if (next !== null) onChange(next);
    }}
    sx={{
      maxWidth: "100%",
      overflowX: "auto",
      gap: 0.5,
      p: 0.5,
      bgcolor: "mist",
      borderRadius: "12px",
      "& .MuiToggleButtonGroup-grouped": {
        flexShrink: 0,
        whiteSpace: "nowrap",
        border: 0,
        borderRadius: "9px",
        px: 1.75,
        color: "text.secondary",
      },
      "& .MuiToggleButtonGroup-grouped.Mui-selected, & .MuiToggleButtonGroup-grouped.Mui-selected:hover":
        { bgcolor: "background.paper", color: "text.primary", boxShadow: 1 },
      // Inside the scrolling box an outer ring would be cut off.
      "& .Mui-focusVisible": { outlineOffset: -3, boxShadow: "none" },
    }}
  >
    {options.map((option) => (
      <ToggleButton key={option.value} value={option.value}>
        {option.label}
      </ToggleButton>
    ))}
  </ToggleButtonGroup>
);
