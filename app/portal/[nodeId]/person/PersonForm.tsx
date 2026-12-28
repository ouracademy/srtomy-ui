"use client";

import { phoneToSend } from "@/app/(components)/phoneToSend";
import React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Autocomplete,
  Box,
  Checkbox,
  Chip,
  FormControlLabel,
  Grid,
  TextField,
  Typography,
} from "@mui/material";
import { differenceInYears, formatISO } from "date-fns";
import {
  Controller,
  FormContainer,
  SelectElement,
  TextFieldElement,
  useForm,
  useFormContext,
  useWatch,
} from "react-hook-form-mui";
import { DatePickerElement } from "react-hook-form-mui/date-pickers";
import { z } from "zod";
import {
  useGetOrganizationsById,
  useGetOrganizationsByIdPositions,
} from "@/app/(api)/generated";
import type {
  CreatePersonRequest,
  PositionSummaryResponse,
} from "@/app/(api)/generated/aPIOvejafiel.schemas";
import {
  toChoice,
  accessHints,
  toPositionChoice,
  type PositionChoice,
} from "./positionSelection";
import { FormSection } from "@/app/(components)/FormSection";
import { RequiredFieldsNote } from "@/app/(components)/RequiredFieldsNote";
import { SaveButton } from "@/app/(components)/SaveButton";
import {
  effectiveMemberState,
  memberStateHelp,
  memberStateLabels,
  memberStates,
} from "@/app/(components)/memberState";
import { TelFieldElement } from "@/app/(components)/TelFieldElement";
import Loading from "@/app/(components)/Loading";
import { ResourceError } from "@/app/(components)/ResourceError";
import { PersonMatches } from "./PersonMatches";
import { PersonHeader } from "./PersonHeader";

const requiredFirstNameMessage = "Por favor ingrese su nombre";
const requiredLastNameMessage = "Por favor ingrese su apellido";
const invalidEmailMessage = "Ingrese un correo válido";

const schema = z.object({
  firstName: z.string().trim().min(1, { message: requiredFirstNameMessage }),
  lastName: z.string().trim().min(1, { message: requiredLastNameMessage }),
  phoneNumber: z.string().optional(),
  email: z.union([z.literal(""), z.string().trim().email(invalidEmailMessage)]),
  // Only read: what was recorded for someone with no birth date.
  age: z.number().optional(),
  birthdate: z.date().optional().nullable(),
  hasBeenBaptized: z.enum(["YES", "NO"]).optional(),
  // Visitor, attending or member. Whoever holds a position is a member.
  memberState: z.enum(memberStates),
  positions: z.array(
    z.object({
      id: z.string().optional(),
      label: z.string(),
    }),
  ),
});

export type PersonDetailFormData = z.infer<typeof schema>;

// Form values -> body of POST/PUT /people. New positions must be created
// first (see resolvePositionIds), so their ids come separately.
export const toPersonPayload = (
  data: PersonDetailFormData,
  organizationId: string,
  positionIds: string[],
): CreatePersonRequest => ({
  firstName: data.firstName,
  lastName: data.lastName,
  phoneNumber: phoneToSend(data.phoneNumber),
  email: data.email.trim() || undefined,
  birthdate: data.birthdate
    ? formatISO(data.birthdate, { representation: "date" })
    : undefined,
  hasBeenBaptized: data.hasBeenBaptized === "YES",
  memberState: effectiveMemberState(data.memberState, positionIds.length),
  organizationId,
  positionIds,
});

type PersonFormProps = {
  initialValues: PersonDetailFormData;
  submit: (data: PersonDetailFormData) => Promise<void>;
  nodeId: string;
  // Without permission to edit, the data is shown but cannot be saved.
  canSave?: boolean;
  // When registering someone new, point out people who may already be them.
  suggestMatches?: boolean;
  // Buttons before the save one, such as deleting the person.
  actions?: React.ReactNode;
  // The id of the person being edited, for the color of their avatar.
  avatarKey?: string;
};

// How involved the person is. With a position they are a member, and it cannot
// be lowered while they hold it.
const MemberStateField = ({ nodeName }: { nodeName: string }) => {
  const { watch, setValue } = useFormContext<PersonDetailFormData>();
  const holdsPosition = watch("positions").length > 0;
  // The select shows the state the person will be saved with.
  React.useEffect(() => {
    if (holdsPosition) setValue("memberState", "MEMBER");
  }, [holdsPosition, setValue]);
  return (
    <SelectElement
      name="memberState"
      label={`Estado en ${nodeName}`}
      fullWidth
      required
      disabled={holdsPosition}
      options={memberStates.map((state) => ({
        id: state,
        label: memberStateLabels[state],
      }))}
      helperText={memberStateHelp}
    />
  );
};

const ageOn = (birthdate: Date) => {
  const years = differenceInYears(new Date(), birthdate);
  return years >= 0 ? years : undefined;
};

export const PersonForm = ({
  initialValues,
  submit,
  nodeId,
  canSave = true,
  suggestMatches = false,
  actions,
  avatarKey,
}: PersonFormProps) => {
  const {
    data: positions,
    error: positionsError,
    isLoading,
  } = useGetOrganizationsByIdPositions(nodeId);
  const { data: node } = useGetOrganizationsById(nodeId);

  const formContext = useForm({
    defaultValues: initialValues,
    resolver: zodResolver(schema),
  });

  if (isLoading) return <Loading />;
  if (!positions) return <ResourceError error={positionsError} />;

  const nodeName = node?.name ?? "este lugar";

  return (
    <FormContainer formContext={formContext} onSuccess={submit}>
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          columnGap: 2,
          rowGap: 1,
        }}
      >
        <PersonHeader
          title={suggestMatches ? `Agregar persona a ${nodeName}` : undefined}
          subtitle={
            suggestMatches
              ? "Escribe el nombre: si ya está en la iglesia, la agregas desde aquí sin duplicarla."
              : "Datos generales de persona"
          }
          back={
            suggestMatches
              ? undefined
              : { href: `/portal/${nodeId}/person`, label: "Personas" }
          }
          avatarKey={avatarKey}
          actions={
            <>
              {actions}
              {canSave && (
                <SaveButton
                  name={suggestMatches ? "Guardar" : "Guardar cambios"}
                  loading={formContext.formState.isSubmitting}
                />
              )}
            </>
          }
        />
        <Box sx={{ width: "100%" }}>
          <Box sx={{ pt: 1, pb: 2.5 }}>
            <RequiredFieldsNote />
          </Box>
          <FormSection
            title="Contacto"
            description="Lo básico para ubicar a la persona."
          >
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextFieldElement
                  fullWidth
                  name="firstName"
                  label="Nombre"
                  required
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextFieldElement
                  fullWidth
                  name="lastName"
                  label="Apellido"
                  required
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TelFieldElement name="phoneNumber" />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextFieldElement
                  fullWidth
                  name="email"
                  label="Correo electrónico"
                  type="email"
                  helperText="Con este correo podrá recibir una invitación a la aplicación."
                />
              </Grid>
            </Grid>
          </FormSection>
          {suggestMatches && <PersonMatches nodeId={nodeId} />}
          <FormSection
            title="Datos personales"
            description="Fecha de nacimiento, edad y bautismo."
          >
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <BirthdateField />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <BaptizedField />
              </Grid>
            </Grid>
          </FormSection>
          <FormSection
            title={`En ${nodeName}`}
            description="Cómo participa y qué responsabilidades tiene aquí."
          >
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <MemberStateField nodeName={nodeName} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <PositionsField positions={positions} />
              </Grid>
            </Grid>
          </FormSection>
        </Box>
      </Box>
    </FormContainer>
  );
};

// The age is not typed: it comes from the birth date and is said under it.
const BirthdateField = () => {
  const { formState } = useFormContext<PersonDetailFormData>();
  const birthdate = useWatch<PersonDetailFormData, "birthdate">({
    name: "birthdate",
  });
  const recorded = formState.defaultValues;
  const age = birthdate
    ? ageOn(birthdate)
    : !recorded?.birthdate && recorded?.age;
  return (
    <DatePickerElement
      sx={{ width: "100%" }}
      name="birthdate"
      label="Fecha de nacimiento"
      helperText={
        typeof age === "number"
          ? `Tiene ${age} ${age === 1 ? "año" : "años"}.`
          : "La edad se calcula sola."
      }
    />
  );
};

// Yes or no, kept as "YES"/"NO" in the form like the radio buttons were.
const BaptizedField = () => {
  const { control } = useFormContext<PersonDetailFormData>();
  return (
    <Controller
      control={control}
      name="hasBeenBaptized"
      render={({ field }) => (
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            Bautismo
          </Typography>
          <FormControlLabel
            sx={{ minHeight: 44 }}
            label="Ya se bautizó"
            control={
              <Checkbox
                checked={field.value === "YES"}
                onChange={(_event, checked) =>
                  field.onChange(checked ? "YES" : "NO")
                }
              />
            }
          />
        </Box>
      )}
    />
  );
};

// Positions of the church, or any new name: it is created when saving.
const PositionsField = ({
  positions,
}: {
  positions: PositionSummaryResponse[];
}) => {
  const { control } = useFormContext<PersonDetailFormData>();
  return (
    <Controller
      control={control}
      name="positions"
      render={({ field }) => (
        <Autocomplete<PositionChoice, true, false, true>
          multiple
          freeSolo
          options={positions.map(toPositionChoice)}
          value={field.value}
          getOptionLabel={(option) =>
            typeof option === "string" ? option : option.label
          }
          isOptionEqualToValue={(option, value) =>
            typeof value !== "string" && option.label === value.label
          }
          onChange={(_event, values) =>
            field.onChange(
              values
                .map((value) => toChoice(value, positions))
                .filter(
                  (choice, index, all) =>
                    choice.label &&
                    all.findIndex((other) => other.label === choice.label) ===
                      index,
                ),
            )
          }
          renderValue={(values, getItemProps) =>
            values.map((option, index) => {
              const { key, ...itemProps } = getItemProps({ index });
              const label = typeof option === "string" ? option : option.label;
              return <Chip key={key} label={label} {...itemProps} />;
            })
          }
          renderInput={(params) => {
            const hints = accessHints(field.value, positions);
            return (
              <TextField
                {...params}
                label="Escriba o seleccione los cargos"
                helperText={
                  <>
                    Si escribe un cargo nuevo, se agregará a los cargos de la
                    iglesia, sin acceso a la aplicación.
                    {hints.length > 0 &&
                      ` Da acceso a la aplicación: ${hints.join("; ")}.`}
                  </>
                }
              />
            );
          }}
        />
      )}
    />
  );
};
