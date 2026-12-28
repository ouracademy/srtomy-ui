import { cleanup, render, screen, waitFor } from "@testing-library/react";
import useSWR from "swr";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SnackbarContext } from "../(components)/SnackbarContext";
import { apiClient } from "../(api)/client";
import { FlagsProvider } from "./flags/FlagsProvider";
import { planError } from "./planError.test-utils";
import { PortalProviders } from "./PortalProviders";

const agent = vi.hoisted(() => ({ url: undefined as string | undefined }));
vi.mock("../(api)/assistant", () => ({
  get agentUrl() {
    return agent.url;
  },
}));
vi.mock("../(api)/client", () => ({ apiClient: { get: vi.fn() } }));
vi.mock("./RequireAuth", () => ({
  RequireAuth: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock("./PlanLimitDialog", () => ({ PlanLimitDialog: () => null }));
vi.mock("./assistant/AssistantProvider", () => ({
  AssistantProvider: ({ children }: { children: React.ReactNode }) => (
    <>
      {children}
      <button type="button">Abrir asistente</button>
    </>
  ),
}));

describe("PortalProviders", () => {
  afterEach(cleanup);

  it("shows the assistant when the agent is configured", () => {
    agent.url = "http://agent.test";
    render(<PortalProviders>contenido</PortalProviders>);

    expect(screen.getByText("contenido")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Abrir asistente" }),
    ).toBeInTheDocument();
  });

  it("hides the assistant without NEXT_PUBLIC_AGENT_URL", () => {
    agent.url = undefined;
    render(<PortalProviders>contenido</PortalProviders>);

    expect(screen.getByText("contenido")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Abrir asistente" }),
    ).not.toBeInTheDocument();
  });

  it("tells the user when a request of the portal fails", async () => {
    vi.mocked(apiClient.get).mockRejectedValueOnce(new Error("500"));
    const showMessage = vi.fn();
    const Reader = () => {
      useSWR("/organizations/n1/positions");
      return null;
    };

    render(
      <SnackbarContext.Provider value={{ message: "", showMessage }}>
        <PortalProviders>
          <Reader />
        </PortalProviders>
      </SnackbarContext.Provider>,
    );

    await waitFor(() =>
      expect(showMessage).toHaveBeenCalledWith(
        "No se pudo cargar la información",
      ),
    );
  });

  it("leaves a read that hit a limit of the plan to its dialog", async () => {
    vi.mocked(apiClient.get).mockRejectedValueOnce(planError("Sin lugar."));
    const showMessage = vi.fn();
    const failed = vi.fn();
    const Reader = () => {
      const { error } = useSWR("/organizations/n1/limited");
      if (error) failed();
      return null;
    };

    render(
      <FlagsProvider values={{ release_plans_and_payments: true }}>
        <SnackbarContext.Provider value={{ message: "", showMessage }}>
          <PortalProviders>
            <Reader />
          </PortalProviders>
        </SnackbarContext.Provider>
      </FlagsProvider>,
    );

    await waitFor(() => expect(failed).toHaveBeenCalled());
    expect(showMessage).not.toHaveBeenCalled();
  });
});
