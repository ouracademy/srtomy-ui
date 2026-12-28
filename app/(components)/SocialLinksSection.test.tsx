import { cleanup, render, screen } from "@testing-library/react";
import { FormContainer } from "react-hook-form-mui";
import { afterEach, describe, expect, it } from "vitest";
import { emptySocialLinks } from "@/app/(components)/SocialLinks";
import { SocialLinksSection } from "./SocialLinksSection";

afterEach(cleanup);

const setup = (disabled = false) => {
  render(
    <FormContainer
      defaultValues={{
        socialLinks: {
          ...emptySocialLinks,
          instagramUrl: "https://instagram.com/jovenes",
        },
      }}
    >
      <SocialLinksSection prefix="socialLinks" disabled={disabled} />
    </FormContainer>,
  );
};

describe("SocialLinksSection", () => {
  it("is a section with a title", () => {
    setup();

    expect(
      screen.getByRole("heading", { name: "Redes sociales y sitio web" }),
    ).toBeTruthy();
  });

  it("has one optional field per network, with the saved links", () => {
    setup();

    for (const name of [
      "Sitio web",
      "Facebook",
      "Instagram",
      "YouTube",
      "TikTok",
    ]) {
      expect(screen.getByRole("textbox", { name })).not.toBeRequired();
    }
    expect(
      (screen.getByRole("textbox", { name: "Instagram" }) as HTMLInputElement)
        .value,
    ).toBe("https://instagram.com/jovenes");
  });

  it("cannot be edited when disabled", () => {
    setup(true);

    expect(
      screen
        .getByRole("textbox", { name: "Facebook" })
        .hasAttribute("disabled"),
    ).toBe(true);
  });
});
