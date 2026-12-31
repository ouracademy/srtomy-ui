"use client";

import { Alert, Box, Button } from "@mui/material";
import React from "react";
import {
  FormContainer,
  TextFieldElement,
  useForm,
  useWatch,
} from "react-hook-form-mui";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormSection } from "@/app/(components)/FormSection";
import { ImageUploadStub } from "@/app/(components)/ImageUploadStub";
import { PageHeader } from "@/app/(components)/PageHeader";
import { RequiredFieldsNote } from "@/app/(components)/RequiredFieldsNote";
import { SaveButton } from "@/app/(components)/SaveButton";
import { SocialLinksSection } from "@/app/(components)/SocialLinksSection";
import { TelFieldElement } from "@/app/(components)/TelFieldElement";
import { VisibilityFields } from "@/app/(components)/VisibilityFields";
import {
  organizationSchema,
  type OrganizationDetailForm,
} from "./LocationSchema";

type LocationFormProps = {
  title: string;
  initialValues: OrganizationDetailForm;
  submit: (data: OrganizationDetailForm) => Promise<void>;
  saveLabel?: string;
  nameLabel?: string;
  // Set when the church's name could not be read: asks for it again.
  onRetryChurchName?: () => void;
  // Without permission to edit, the data is shown but cannot be saved.
  canSave?: boolean;
  // Address of the public page, to show and copy.
  slug?: string;
  onCopy?: (url: string) => void;
};

// Name, contact and links of a church or a location.
export const LocationForm = ({
  title,
  submit,
  initialValues,
  saveLabel = "Guardar cambios",
  nameLabel = "Nombre",
  onRetryChurchName,
  canSave = true,
  slug,
  onCopy,
}: LocationFormProps) => {
  const formContext = useForm({
    defaultValues: initialValues,
    resolver: zodResolver(organizationSchema),
  });
  // The church's name may arrive after the form, when it is asked for again.
  const { churchName } = initialValues;
  React.useEffect(() => {
    if (
      churchName !== undefined &&
      formContext.getValues("churchName") === undefined
    ) {
      formContext.setValue("churchName", churchName);
    }
  }, [churchName, formContext]);

  return (
    <FormContainer formContext={formContext} onSuccess={submit}>
      <PageHeader
        title={title}
        subtitle="Lo que ven las personas en el directorio y en la página pública."
        actions={
          canSave && (
            <SaveButton
              name={saveLabel}
              loading={formContext.formState.isSubmitting}
            />
          )
        }
      />
      <Box sx={{ mb: 3 }}>
        <RequiredFieldsNote />
      </Box>
      <FormSection
        title="Identidad"
        description="Nombre, dirección y teléfono."
      >
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "minmax(0, 1fr)",
              sm: "repeat(2, minmax(0, 1fr))",
            },
            gap: 2,
          }}
        >
          <Box sx={{ gridColumn: "1 / -1" }}>
            <LocationImage />
          </Box>
          {onRetryChurchName && (
            <Alert
              severity="error"
              sx={{ gridColumn: "1 / -1" }}
              action={
                <Button color="inherit" onClick={onRetryChurchName}>
                  Reintentar
                </Button>
              }
            >
              No se pudo cargar el nombre de la iglesia.
            </Alert>
          )}
          {initialValues.churchName !== undefined && (
            <Box sx={{ gridColumn: "1 / -1" }}>
              <TextFieldElement
                name="churchName"
                label="Nombre de la iglesia"
                required
                fullWidth
              />
            </Box>
          )}
          <TextFieldElement name="name" label={nameLabel} required fullWidth />
          <TelFieldElement name="phoneNumber" />
          <Box sx={{ gridColumn: "1 / -1" }}>
            <TextFieldElement name="address" label="Dirección" fullWidth />
          </Box>
        </Box>
      </FormSection>
      <SocialLinksSection prefix="socialLinks" />
      <VisibilityFields orgChart slug={slug} onCopy={onCopy} />
    </FormContainer>
  );
};

// Inside the form: the default icon follows the name as it is typed.
const LocationImage = () => {
  const name = useWatch({ name: "name" });
  return <ImageUploadStub name={name} type="LOCATION" />;
};
