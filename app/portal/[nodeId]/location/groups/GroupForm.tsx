import { Alert, Box, Grid } from "@mui/material";
import {
  FormContainer,
  TextFieldElement,
  useForm,
  useWatch,
} from "react-hook-form-mui";
import React from "react";
import { GroupHeader } from "./GroupHeader";
import { TypeCheckboxes } from "@/app/(components)/TypeCheckboxes";
import { GroupTypeLabels } from "./Group";
import { SocialLinksSection } from "@/app/(components)/SocialLinksSection";
import { VisibilitySection } from "@/app/(components)/VisibilityFields";
import { ImageUploadStub } from "@/app/(components)/ImageUploadStub";
import { RequiredFieldsNote } from "@/app/(components)/RequiredFieldsNote";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FormSection } from "@/app/(components)/FormSection";
import { SaveButton } from "@/app/(components)/SaveButton";
import { socialLinksSchema } from "@/app/(components)/SocialLinks";
import { visibilitySchema } from "@/app/(components)/visibility";

const groupTypes = [
  { id: "GROUP", label: GroupTypeLabels.GROUP },
  { id: "MINISTRY", label: GroupTypeLabels.MINISTRY },
] as const;

const baseSchema = z.object({
  name: z
    .string()
    .min(1, { message: "Por favor ingrese el nombre del Grupo o ministerio" }),
  description: z.string().optional(),
  type: z.enum(["GROUP", "MINISTRY"]),
  ...visibilitySchema.shape,
  socialLinks: socialLinksSchema,
});

export const initialValuesSchema = baseSchema;

export type GroupInitialValues = z.infer<typeof initialValuesSchema>;

type GroupFormContext = {
  initialValues: GroupInitialValues;
  submit: (data: GroupInitialValues) => Promise<void>;
  saveLabel?: string;
  canSave?: boolean;
  // Address of the public page, to show and copy.
  slug?: string;
  onCopy?: (url: string) => void;
};

export const GroupForm = ({
  submit,
  initialValues,
  saveLabel = "Guardar cambios",
  canSave = true,
  slug,
  onCopy,
}: GroupFormContext) => {
  const formContext = useForm({
    defaultValues: initialValues,
    resolver: zodResolver(initialValuesSchema),
  });

  return (
    <FormContainer formContext={formContext} onSuccess={submit}>
      <GroupHeader
        actions={
          canSave && (
            <SaveButton
              name={saveLabel}
              loading={formContext.formState.isSubmitting}
            />
          )
        }
      />
      {!canSave && (
        <Alert severity="info" sx={{ mb: 3 }}>
          Puede ver estos datos, pero no cambiarlos. Pídale a un líder que lo
          haga.
        </Alert>
      )}
      <Box sx={{ mb: 3 }}>
        <RequiredFieldsNote />
      </Box>
      <FormSection
        title="Identidad"
        description="Cómo se llama y de qué trata."
      >
        <Grid container spacing={2}>
          <Grid size={12}>
            <GroupImage />
          </Grid>
          <Grid size={12}>
            <TextFieldElement
              fullWidth
              name="name"
              label="Nombre"
              required
              disabled={!canSave}
            />
          </Grid>
          <Grid size={12}>
            <TypeCheckboxes
              name="type"
              label="Tipo"
              options={groupTypes}
              disabled={!canSave}
            />
          </Grid>
          <Grid size={12}>
            <TextFieldElement
              fullWidth
              name="description"
              label="Descripción"
              multiline
              rows={3}
              disabled={!canSave}
            />
          </Grid>
        </Grid>
      </FormSection>
      <SocialLinksSection prefix="socialLinks" disabled={!canSave} />
      <FormSection title="Reunión" description="Cuándo se junta.">
        <TextFieldElement
          fullWidth
          name="schedule"
          label="Horario"
          placeholder="Sábados 5 pm"
          disabled={!canSave}
        />
      </FormSection>
      <VisibilitySection disabled={!canSave} slug={slug} onCopy={onCopy} />
    </FormContainer>
  );
};

// Inside the form: the default icon follows the name and type as they change.
const GroupImage = () => {
  const [name, type] = useWatch({ name: ["name", "type"] });
  return <ImageUploadStub name={name} type={type} />;
};
