import { cleanup, render, screen, within } from "@testing-library/react";
import HomeOutlinedIcon from "@mui/icons-material/HomeOutlined";
import { afterEach, describe, expect, it } from "vitest";
import { PortalMenu } from "./PortalMenu";

afterEach(cleanup);

const Icon = HomeOutlinedIcon;
const items = [
  { label: "Inicio", href: "/portal/s", Icon },
  { label: "Personas", href: "/portal/s/person", Icon },
  { label: "WhatsApp", href: "/portal/s/whatsapp", Icon, admin: true },
];

describe("PortalMenu", () => {
  it("renders a link per item, those of administration in their own group", () => {
    render(<PortalMenu items={items} />);

    const menu = screen.getByRole("list", { name: "Menú principal" });
    expect(within(menu).getAllByRole("link")).toHaveLength(3);
    expect(screen.getByRole("link", { name: "Personas" })).toHaveAttribute(
      "href",
      "/portal/s/person",
    );
    const admin = within(menu).getByRole("list", { name: "Administrar" });
    expect(
      within(admin)
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["WhatsApp"]);
  });

  it("marks only the current section", () => {
    render(<PortalMenu items={items} activeHref="/portal/s/person" />);

    expect(screen.getByRole("link", { name: "Personas" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Inicio" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("has no administration group without its items", () => {
    render(<PortalMenu items={items.slice(0, 2)} />);

    expect(screen.queryByText("Administrar")).not.toBeInTheDocument();
  });
});
