import { cleanup, render, screen, within } from "@testing-library/react";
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

  it("marks each field with the icon of its network, without changing its name", () => {
    setup();

    for (const [name, icon] of [
      ["Sitio web", "LanguageIcon"],
      ["Facebook", "FacebookIcon"],
      ["Instagram", "InstagramIcon"],
      ["YouTube", "YouTubeIcon"],
      ["TikTok", "MusicNoteIcon"],
    ] as const) {
      const field = screen.getByRole("textbox", { name }).parentElement;
      expect(field).not.toBeNull();
      expect(within(field as HTMLElement).getByTestId(icon)).toBeTruthy();
    }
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
