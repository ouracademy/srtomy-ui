"use client";

import { Box } from "@mui/material";
import { TextFieldElement } from "react-hook-form-mui";
import { FormSection } from "./FormSection";
import { socialLinkFields } from "./SocialLinks";

type SocialLinksSectionProps = Readonly<{
  // `prefix` is the path of the links object in the form values.
  prefix: string;
  disabled?: boolean;
}>;

// The public links of a church, location, group or ministry.
export const SocialLinksSection = ({
  prefix,
  disabled = false,
}: SocialLinksSectionProps) => (
  <FormSection
    title="Redes sociales y sitio web"
    description="Dónde más encuentran a la iglesia."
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
      {socialLinkFields.map(({ name, label, placeholder }) => (
        <TextFieldElement
          key={name}
          name={`${prefix}.${name}`}
          label={label}
          placeholder={placeholder}
          fullWidth
          disabled={disabled}
        />
      ))}
    </Box>
  </FormSection>
);
