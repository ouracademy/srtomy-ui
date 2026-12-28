import { useAuth0 } from "@auth0/auth0-react";
import { FormContainer, TextFieldElement } from "react-hook-form-mui";
import { FormSection } from "./FormSection";
import { PageHeader } from "./PageHeader";

export const ProfileForm = ({ subtitle }: Readonly<{ subtitle?: string }>) => {
  const { user } = useAuth0();

  return (
    <FormContainer
      values={{
        email: user?.email,
      }}
    >
      <PageHeader title="Perfil" subtitle={subtitle} />
      <FormSection title="Tu cuenta" description="El correo con el que entras.">
        <TextFieldElement
          name="email"
          label="Correo electrónico"
          type="email"
          fullWidth
        />
      </FormSection>
    </FormContainer>
  );
};
