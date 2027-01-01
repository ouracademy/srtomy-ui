import type { OrganizationNode } from "@/app/(components)/organizationTree";

// A church with its location and a group, as GET /me/organizations answers it.
export const soleChurchNodes = (locationCount?: number): OrganizationNode[] => [
  {
    id: "church",
    name: "Iglesia Vida Nueva",
    type: "CHURCH",
    accessible: true,
    locationCount,
  },
  {
    id: "location",
    name: "Sede Principal",
    type: "LOCATION",
    parentId: "church",
    accessible: true,
  },
  {
    id: "group",
    name: "Grupo Mujeres",
    type: "GROUP",
    parentId: "location",
    accessible: true,
  },
];

export const flag = { release_single_location: true };
