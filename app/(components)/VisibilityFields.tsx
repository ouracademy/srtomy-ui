"use client";

import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import {
  Box,
  Button,
  FormControlLabel,
  Radio,
  RadioGroup,
  Stack,
  Typography,
} from "@mui/material";
import {
  CheckboxElement,
  Controller,
  TextFieldElement,
  useFormContext,
  useWatch,
} from "react-hook-form-mui";
import { FormSection } from "./FormSection";
import {
  memberVisibilities,
  memberVisibilityLabels,
  publicPagePath,
  type MemberVisibility,
} from "./visibility";

type VisibilitySectionProps = Readonly<{
  // Without permission to edit, the options are shown but cannot be changed.
  disabled?: boolean;
  // Offer the org chart switch (churches and locations only).
  orgChart?: boolean;
  // Slug of the node, to show the address of its public page.
  slug?: string;
  // Copies the address to the clipboard.
  onCopy?: (url: string) => void;
}>;

// "Horario" and "Visibilidad" of a church or location. The form must have
// `schedule`, `memberVisibility` and `showOrgChart` fields.
export const VisibilityFields = (props: VisibilitySectionProps) => (
  <>
    <FormSection title="Horario" description="Cuándo se reúnen.">
      <TextFieldElement
        name="schedule"
        label="Horario de reunión"
        placeholder="Sábados 5 pm"
        fullWidth
      />
    </FormSection>
    <VisibilitySection {...props} />
  </>
);

// Who sees the list of people of a node. The form must have a
// `memberVisibility` field.
export const VisibilitySection = ({
  disabled = false,
  orgChart = false,
  slug,
  onCopy,
}: VisibilitySectionProps) => {
  const { control } = useFormContext();
  const visibility = useWatch({ name: "memberVisibility" }) as MemberVisibility;
  const url = slug
    ? `${globalThis.location?.origin ?? ""}${publicPagePath(slug)}`
    : undefined;

  return (
    <FormSection
      title="Visibilidad"
      description="Nunca se muestra a menores de 18 años, y la página pública solo nombra a personas con edad registrada."
    >
      <Typography aria-hidden="true" sx={{ fontWeight: 600, mb: 0.5 }}>
        ¿Quién ve la lista de personas?
      </Typography>
      <Controller
        control={control}
        name="memberVisibility"
        render={({ field }) => (
          <RadioGroup
            name={field.name}
            value={field.value}
            onChange={(_event, value) => field.onChange(value)}
            aria-label="¿Quién ve la lista de personas?"
          >
            {memberVisibilities.map((value) => (
              <VisibilityOption key={value} value={value} disabled={disabled} />
            ))}
          </RadioGroup>
        )}
      />
      <Typography variant="body2" sx={{ color: "text.secondary", mt: 1.5 }}>
        El nombre, la descripción, el horario y el equipo se ven siempre en el
        directorio de la iglesia.
      </Typography>
      {orgChart && (
        <Box sx={{ mt: 1.5 }}>
          <CheckboxElement
            name="showOrgChart"
            label="Mostrar el organigrama en la página pública"
            disabled={disabled}
          />
        </Box>
      )}
      {url && visibility === "PUBLIC" && (
        <Stack
          direction="row"
          sx={{
            alignItems: "center",
            flexWrap: "wrap",
            gap: 1,
            mt: 2,
            p: 1.25,
            pl: 2,
            borderRadius: "12px",
            bgcolor: "mist",
          }}
        >
          <Typography
            variant="body2"
            sx={{ flex: "1 1 200px", minWidth: 0, overflowWrap: "anywhere" }}
          >
            Página pública: <a href={url}>{url}</a>
          </Typography>
          {onCopy && (
            <Button
              variant="outlined"
              startIcon={<ContentCopyIcon />}
              onClick={() => onCopy(url)}
              sx={{ bgcolor: "background.paper" }}
            >
              Copiar enlace
            </Button>
          )}
        </Stack>
      )}
    </FormSection>
  );
};

const VisibilityOption = ({
  value,
  disabled,
}: Readonly<{ value: MemberVisibility; disabled: boolean }>) => {
  const { label, help } = memberVisibilityLabels[value];
  const titleId = `visibility-${value}-title`;
  const helpId = `visibility-${value}-help`;
  return (
    <FormControlLabel
      value={value}
      disabled={disabled}
      sx={{ alignItems: "flex-start", mr: 0, py: 0.5 }}
      control={
        <Radio
          slotProps={{
            input: {
              "aria-labelledby": titleId,
              "aria-describedby": helpId,
            },
          }}
        />
      }
      label={
        <Box sx={{ pt: 1 }}>
          <Typography id={titleId} sx={{ fontWeight: 600, fontSize: 15 }}>
            {label}
          </Typography>
          <Typography
            id={helpId}
            variant="body2"
            sx={{ color: "text.secondary" }}
          >
            {help}
          </Typography>
        </Box>
      }
    />
  );
};
