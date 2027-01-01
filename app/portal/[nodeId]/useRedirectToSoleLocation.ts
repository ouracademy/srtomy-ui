import { usePathname, useRouter } from "next/navigation";
import React from "react";
import { useSoleLocation } from "../useSoleLocation";

// A church with a single location has no screens of its own: the same page of
// its location opens instead. True while this node must not be shown, because
// it is leaving or it is not known yet.
export const useRedirectToSoleLocation = (nodeId: string): boolean => {
  const router = useRouter();
  const pathname = usePathname();
  const { soleOf, isPending } = useSoleLocation();
  const sole = soleOf(nodeId);
  const target = sole?.church.id === nodeId ? sole.location.id : undefined;

  React.useEffect(() => {
    if (!target) return;
    const { search, hash } = window.location;
    const path = pathname.replace(`/portal/${nodeId}`, `/portal/${target}`);
    router.replace(`${path}${search}${hash}`);
  }, [target, nodeId, pathname, router]);

  return isPending || Boolean(target);
};
