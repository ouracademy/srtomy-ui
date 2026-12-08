"use client";

import CheckIcon from "@mui/icons-material/Check";
import { Box, Checkbox, FormControlLabel, Stack } from "@mui/material";
import { useController } from "react-hook-form-mui";
import { FormCaption } from "./FormCaption";

type TypeOption = Readonly<{ id: string | number; label: string }>;

type TypeCheckboxesProps = Readonly<{
  // The field of the form that holds the id of the chosen option.
  name: string;
  label: string;
  options: readonly TypeOption[];
  disabled?: boolean;
  // The label beside the options instead of above them, to take one row.
  inline?: boolean;
}>;

const BOX = 26;

const emptyBox = (
  <Box
    component="span"
    sx={{
      width: BOX,
      height: BOX,
      border: 2,
      borderColor: "text.primary",
      borderRadius: "7px",
      transition: "background-color .3s, border-color .3s",
    }}
  />
);

const checkedBox = (
  <Box
    component="span"
    sx={{
      width: BOX,
      height: BOX,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      bgcolor: "primary.dark",
      borderRadius: "7px",
    }}
  >
    <CheckIcon sx={{ fontSize: 18, color: "#ffffff" }} />
  </Box>
);

// Choose one of a few kinds (Grupo or Ministerio, Evento or Curso) from a
// plain list of checkboxes. Only one can be checked, and checking the chosen
// one again keeps it, so the field always has a value. Must be rendered inside
// a FormContainer.
export const TypeCheckboxes = ({
  name,
  label,
  options,
  disabled = false,
  inline = false,
}: TypeCheckboxesProps) => {
  const { field } = useController({ name });
  const captionId = `${name}-caption`;

  return (
    <Stack
      spacing={inline ? 2 : 1}
      direction={inline ? "row" : "column"}
      sx={{ alignItems: inline ? "center" : undefined }}
    >
      <FormCaption id={captionId}>{label}</FormCaption>
      <Stack
        role="group"
        aria-labelledby={captionId}
        spacing={0.75}
        direction="row"
      >
        {options.map((option) => (
          <FormControlLabel
            key={option.id}
            label={option.label}
            disabled={disabled}
            control={
              <Checkbox
                checked={field.value === option.id}
                onChange={() => field.onChange(option.id)}
                onBlur={field.onBlur}
                slotProps={{ input: { ref: field.ref } }}
                icon={emptyBox}
                checkedIcon={checkedBox}
                disableRipple
                sx={{
                  p: 0,
                  mr: 2,
                  "&:hover": { bgcolor: "transparent" },
                  "&.Mui-focusVisible": {
                    outline: 3,
                    outlineStyle: "solid",
                    outlineColor: "primary.dark",
                    outlineOffset: 2,
                    borderRadius: "7px",
                  },
                }}
              />
            }
            sx={{
              m: 0,
              py: 0.75,
              pr: 2,
              width: "fit-content",
              // The soft press: it gives under the click and settles back,
              // and only runs on a click.
              transition: "transform .5s cubic-bezier(.34, 1.56, .64, 1)",
              "&:active:not(.Mui-disabled)": {
                transform: "scale(.97)",
                transition: "transform .12s ease-out",
              },
              "& .MuiFormControlLabel-label": {
                fontSize: 18,
                fontWeight: 500,
              },
              "&.Mui-disabled": { opacity: 0.55 },
              "& .MuiFormControlLabel-label.Mui-disabled": {
                color: "text.primary",
              },
              "@media (prefers-reduced-motion: reduce)": {
                transition: "none",
                "&:active:not(.Mui-disabled)": { transform: "none" },
              },
            }}
          />
        ))}
      </Stack>
    </Stack>
  );
};
