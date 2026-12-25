import { useGetMePermissions } from "@/app/(api)/generated";

// Permissions the signed-in user holds on a node (inherited ones included), to
// show or hide actions. Only cosmetic: the API checks every request anyway.
export type Permission =
  | "org.read"
  | "org.update"
  | "org.create_child"
  | "org.delete"
  | "members.read"
  | "members.write"
  | "members.delete"
  | "members.follow_up"
  | "events.read"
  | "events.write"
  | "attendance.write"
  | "registrations.read"
  | "registrations.configure"
  | "registrations.close"
  | "registrations.remove"
  | "positions.manage"
  | "iam.read"
  | "iam.manage"
  | "invitations.send"
  | "billing.manage";

export const usePermissions = (organizationId: string | undefined) => {
  const { data, isLoading } = useGetMePermissions(
    { organizationId: organizationId ?? "" },
    { swr: { enabled: Boolean(organizationId) } },
  );
  return {
    isLoading,
    // False while they load, without a node, and when reading them failed.
    isKnown: data !== undefined,
    permissions: data ?? [],
    can: (permission: Permission) => (data ?? []).includes(permission),
  };
};
