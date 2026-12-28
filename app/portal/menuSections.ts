// Which section of the portal a route belongs to, for the menu and breadcrumb.

type Section = Readonly<{
  label: string;
  href: string;
  // Only its own route: a node's home is the prefix of every other screen.
  exact?: boolean;
  // Routes outside `href` that belong to this section.
  also?: readonly string[];
}>;

// The item whose route is the closest to the pathname.
export const activeItem = <T extends Section>(
  items: readonly T[],
  pathname: string,
): T | undefined => {
  let best: T | undefined;
  let length = 0;
  for (const item of items) {
    for (const route of [item.href, ...(item.also ?? [])]) {
      const matches =
        pathname === route || (!item.exact && pathname.startsWith(`${route}/`));
      if (matches && route.length > length) {
        best = item;
        length = route.length;
      }
    }
  }
  return best;
};

// The screens that are reached from somewhere else than the menu.
const unlisted: Readonly<Record<string, string>> = {
  me: "Mi espacio",
  profile: "Perfil",
  billing: "Plan y pagos",
};

export const sectionLabel = (
  items: readonly Section[],
  pathname: string,
): string | undefined =>
  activeItem(items, pathname)?.label ??
  unlisted[pathname.split("/").at(-1) ?? ""];
