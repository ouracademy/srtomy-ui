"use client";

import { Box } from "@mui/material";
import { FormSection } from "./FormSection";
import { SocialLinkField } from "./SocialLinkField";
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
    description="Dónde más los encuentran."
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
        <SocialLinkField
          key={name}
          path={`${prefix}.${name}`}
          name={name}
          label={label}
          placeholder={placeholder}
          disabled={disabled}
        />
      ))}
    </Box>
  </FormSection>
);
