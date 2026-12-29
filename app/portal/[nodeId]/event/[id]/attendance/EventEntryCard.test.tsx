import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EventEntryCard } from "./EventEntryCard";
import { oneOff, renderInForm } from "./eventEditor.test-utils";

// The test utilities bring the edit mode, which saves through the API.
vi.mock("@/app/(api)/generated", () => ({}));

afterEach(cleanup);

const subEvent = {
  ...oneOff,
  parentEventId: "55555555-5555-5555-5555-555555555555",
};

describe("EventEntryCard", () => {
  it("shows how the sub-event is entered, starting with the sign-up of its event", () => {
    renderInForm(<EventEntryCard parentTitle="Congreso" />, subEvent);

    expect(screen.getByRole("region", { name: "Inscripción" })).toBeVisible();
    expect(
      screen.getByRole("combobox", { name: "Inscripción" }),
    ).toHaveTextContent("La del evento");
    expect(
      screen.getByText(
        "Quien se inscribe al evento puede entrar a este sub-evento.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("changes the mode in the form, and for its own sign-up asks if only who is in the event may", async () => {
    const { user, values } = renderInForm(
      <EventEntryCard parentTitle="Congreso" />,
      subEvent,
    );

    await user.click(screen.getByRole("combobox", { name: "Inscripción" }));
    await user.click(screen.getByRole("option", { name: "Propia" }));

    expect(values().registrationMode).toBe("OWN");
    await user.click(
      screen.getByRole("checkbox", {
        name: "Solo para quienes ya se inscribieron a «Congreso»",
      }),
    );
    expect(values().requiresContainerRegistration).toBe(true);
  });
});
