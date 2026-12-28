import { describe, expect, it } from "vitest";
import { activeItem, sectionLabel } from "./menuSections";

const items = [
  { label: "Inicio", href: "/portal/s", exact: true },
  { label: "Sede", href: "/portal/s/location" },
  {
    label: "Grupos y ministerios",
    href: "/portal/s/groups",
    also: ["/portal/s/location/groups", "/portal/s/location/new"],
  },
  { label: "Personas", href: "/portal/s/person" },
];

describe("activeItem", () => {
  it.each([
    ["/portal/s", "Inicio"],
    ["/portal/s/location", "Sede"],
    ["/portal/s/person/create", "Personas"],
    ["/portal/s/location/groups/create", "Grupos y ministerios"],
    ["/portal/s/location/new", "Grupos y ministerios"],
  ])("on %s is %s", (pathname, label) => {
    expect(activeItem(items, pathname)?.label).toBe(label);
  });

  it.each(["/portal/s/profile", "/portal/s/personal", "/portal/me", ""])(
    "is none on %s",
    (pathname) => {
      expect(activeItem(items, pathname)).toBeUndefined();
    },
  );
});

describe("sectionLabel", () => {
  it("is the active item's", () => {
    expect(sectionLabel(items, "/portal/s/person/1")).toBe("Personas");
  });

  it.each([
    ["/portal/s/profile", "Perfil"],
    ["/portal/s/billing", "Plan y pagos"],
    ["/portal/me", "Mi espacio"],
    ["/portal/profile", "Perfil"],
  ])("names %s, which has no menu item, %s", (pathname, label) => {
    expect(sectionLabel(items, pathname)).toBe(label);
  });

  it("is empty on the way in to the portal", () => {
    expect(sectionLabel([], "/portal")).toBeUndefined();
  });
});
