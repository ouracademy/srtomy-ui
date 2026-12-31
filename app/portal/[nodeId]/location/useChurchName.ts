import {
  putOrganizationsById,
  useGetOrganizationsById,
} from "@/app/(api)/generated";
import { usePermissions } from "@/app/(hooks)/usePermissions";
import { useSoleLocation } from "@/app/portal/useSoleLocation";
import { toOrganizationForm, toOrganizationPayload } from "./LocationSchema";

// The data of the only location of a church also carry the church's name, for
// whoever can edit the church.
export const useChurchName = (nodeId: string | undefined) => {
  const { soleOf, isPending } = useSoleLocation();
  const sole = soleOf(nodeId);
  const single = sole?.location.id === nodeId ? sole : undefined;
  const { can, isLoading: loadingPermissions } = usePermissions(
    single?.church.id,
  );
  const edits = Boolean(single) && can("org.update");
  const {
    data: church,
    error,
    isLoading: loadingChurch,
    mutate,
  } = useGetOrganizationsById(single?.church.id ?? "", {
    swr: { enabled: edits },
  });

  return {
    single: Boolean(single),
    // Asking again after a failure does not hide the screen.
    isLoading: isPending || loadingPermissions || (loadingChurch && !error),
    failed: edits && !church,
    retry: () => mutate(),
    /** The name to edit, or undefined when this screen does not edit it. */
    value: edits ? church?.name : undefined,
    save: async (name: string | undefined) => {
      if (!edits || !church?.id || !name || name === church.name) return;
      // The API overwrites the whole node, so the church travels as it is.
      await putOrganizationsById(church.id, {
        ...toOrganizationPayload(toOrganizationForm(church), {
          description: church.description,
        }),
        name,
      });
      await mutate();
    },
  };
};
