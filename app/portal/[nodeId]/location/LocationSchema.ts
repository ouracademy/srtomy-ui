import { phoneToSend } from "@/app/(components)/phoneToSend";
import { z } from "zod";
import type {
  OrganizationRequest,
  OrganizationResponse,
} from "@/app/(api)/generated/aPIOvejafiel.schemas";
import {
  toVisibilityForm,
  toVisibilityRequest,
  visibilitySchema,
} from "@/app/(components)/visibility";
import {
  socialLinksSchema,
  toSocialLinksForm,
  toSocialLinksRequest,
} from "@/app/(components)/SocialLinks";

// Details of a church or a location. Positions (cargos) are no longer edited
// here: they belong to the church and have their own section.
export const organizationSchema = z.object({
  name: z.string().trim().min(1, { message: "Por favor ingrese el nombre" }),
  // The name of the church, edited from the data of its only location.
  churchName: z
    .string()
    .trim()
    .min(1, { message: "Por favor ingrese el nombre de la iglesia" })
    .optional(),
  address: z.string(),
  phoneNumber: z.string(),
  socialLinks: socialLinksSchema,
  ...visibilitySchema.shape,
});

export type OrganizationDetailForm = z.infer<typeof organizationSchema>;

export const toOrganizationForm = (
  organization: OrganizationResponse,
): OrganizationDetailForm => ({
  name: organization.name ?? "",
  address: organization.address ?? "",
  phoneNumber: organization.phoneNumber ?? "",
  socialLinks: toSocialLinksForm(organization.socialLinks),
  ...toVisibilityForm(organization),
});

// The API overwrites the whole node on update, so the description the form
// does not edit must travel with the request or it would be cleared on save.
export const toOrganizationPayload = (
  values: OrganizationDetailForm,
  { description, parentId }: { description?: string; parentId?: string },
): OrganizationRequest => ({
  name: values.name.trim(),
  description: description ?? "",
  address: values.address,
  phoneNumber: phoneToSend(values.phoneNumber),
  socialLinks: toSocialLinksRequest(values.socialLinks),
  ...toVisibilityRequest(values),
  parentId,
});
