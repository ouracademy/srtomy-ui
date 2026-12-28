import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FlagsProvider } from "./flags/FlagsProvider";
import { TopBar } from "./TopBar";

// Each bell and the other actions have their own tests.
vi.mock("@/app/(api)/generated", () => ({
  useGetMeOrganizations: () => ({ data: [] }),
}));
vi.mock("./EventsBell", () => ({
  EventsBell: () => <span>inscripciones</span>,
}));
vi.mock("./NotificationsBell", () => ({
  NotificationsBell: () => <span>avisos</span>,
}));
vi.mock("./UserMenu", () => ({ UserMenu: () => null }));
vi.mock("./OrganizationSwitcher", () => ({ OrganizationSwitcher: () => null }));
vi.mock("./assistant/AssistantProvider", () => ({
  AssistantTrigger: () => null,
}));

const renderBar = (release_notifications: boolean) =>
  render(
    <FlagsProvider values={{ release_notifications }}>
      <TopBar path={[]} onSwitch={() => {}} />
    </FlagsProvider>,
  );

afterEach(cleanup);

describe("TopBar", () => {
  it("keeps the bell of the sign-ups while the flag is off", () => {
    renderBar(false);

    expect(screen.getByText("inscripciones")).toBeTruthy();
    expect(screen.queryByText("avisos")).toBeNull();
  });

  it("shows the bell of the notices with the flag on", () => {
    renderBar(true);

    expect(screen.getByText("avisos")).toBeTruthy();
    expect(screen.queryByText("inscripciones")).toBeNull();
  });
});
