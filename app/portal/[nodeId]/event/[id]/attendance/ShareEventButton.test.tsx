import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { ShareEventButton } from "./ShareEventButton";

const api = vi.hoisted(() => ({
  postEventsByIdShares: vi.fn(),
  mutate: vi.fn(),
}));

vi.mock("@/app/(api)/generated", () => ({
  useGetEventsByIdSharing: () => ({
    data: {
      generalAccess: "RESTRICTED",
      slug: "abc123",
      isACourse: false,
      shares: [],
      registrations: 0,
    },
    mutate: api.mutate,
  }),
  postEventsByIdShares: api.postEventsByIdShares,
  putEventsByIdSharing: vi.fn(),
  deleteEventsByIdSharesByShareId: vi.fn(),
  postEventsByIdSharingLinkRenew: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const shareWith = async (email: string) => {
  const showMessage = vi.fn();
  const user = userEvent.setup();
  render(
    <SnackbarContext.Provider value={{ message: "", showMessage }}>
      <ShareEventButton eventId="e1" title="Retiro" asButton />
    </SnackbarContext.Provider>,
  );

  await user.click(screen.getByRole("button", { name: "Compartir" }));
  await user.type(screen.getByLabelText("Correo de la persona"), email);
  await user.click(screen.getByRole("button", { name: "Agregar" }));
  await user.click(screen.getByRole("button", { name: "Guardar" }));

  return showMessage;
};

describe("ShareEventButton", () => {
  it("says the email did not leave and asks to send the link by hand", async () => {
    api.postEventsByIdShares.mockResolvedValue({ emailStatus: "FAILED" });

    const showMessage = await shareWith("luis@x.org");

    expect(api.postEventsByIdShares).toHaveBeenCalledWith("e1", {
      email: "luis@x.org",
      role: "VIEWER",
    });
    expect(showMessage).toHaveBeenCalledWith(
      "Se compartió con luis@x.org, pero el correo no salió. Copie el enlace y envíelo usted.",
    );
  });

  it("only says the changes were saved when the email is on its way", async () => {
    api.postEventsByIdShares.mockResolvedValue({ emailStatus: "PENDING" });

    const showMessage = await shareWith("luis@x.org");

    expect(showMessage).toHaveBeenCalledExactlyOnceWith("Cambios guardados");
  });
});
