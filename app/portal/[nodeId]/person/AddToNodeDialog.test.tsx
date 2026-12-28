import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SnackbarContext } from "@/app/(components)/SnackbarContext";
import { AddToNodeDialog } from "./AddToNodeDialog";

const api = vi.hoisted(() => ({ put: vi.fn() }));
vi.mock("@/app/(api)/generated", () => ({
  putPeopleByIdMembershipsByOrganizationId: api.put,
}));

const showMessage = vi.fn();
const close = vi.fn();
const onAdded = vi.fn();

const open = () =>
  render(
    <SnackbarContext.Provider value={{ message: "", showMessage }}>
      <AddToNodeDialog
        person={{ id: "p1", name: "Ana Diaz" }}
        nodeId="n1"
        nodeName="Jóvenes"
        close={close}
        onAdded={onAdded}
      />
    </SnackbarContext.Provider>,
  );

describe("AddToNodeDialog", () => {
  beforeEach(() => {
    api.put.mockReset().mockResolvedValue(undefined);
    showMessage.mockReset();
    close.mockReset();
    onAdded.mockReset();
  });
  afterEach(cleanup);

  it("adds the person as a visitor by default", async () => {
    const user = userEvent.setup();
    open();

    expect(screen.getByText("Agregar a Ana Diaz a Jóvenes")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Agregar" }));

    await waitFor(() => expect(onAdded).toHaveBeenCalledOnce());
    expect(api.put).toHaveBeenCalledWith("p1", "n1", {
      memberState: "VISITOR",
    });
    expect(close).toHaveBeenCalled();
  });

  it("does not submit the form it is opened from", async () => {
    const user = userEvent.setup();
    const submitOuter = vi.fn();
    render(
      <SnackbarContext.Provider value={{ message: "", showMessage }}>
        <form onSubmit={submitOuter}>
          <AddToNodeDialog
            person={{ id: "p1", name: "Ana Diaz" }}
            nodeId="n1"
            nodeName="Jóvenes"
            close={close}
            onAdded={onAdded}
          />
        </form>
      </SnackbarContext.Provider>,
    );

    await user.click(screen.getByRole("button", { name: "Agregar" }));

    await waitFor(() => expect(onAdded).toHaveBeenCalledOnce());
    expect(submitOuter).not.toHaveBeenCalled();
  });

  it("says why it failed and stays open", async () => {
    const user = userEvent.setup();
    api.put.mockRejectedValue(
      new AxiosError("failed", "ERR_BAD_REQUEST", undefined, undefined, {
        status: 400,
        data: { detail: "Quien tiene un cargo es miembro" },
      } as never),
    );
    open();

    await user.click(screen.getByRole("button", { name: "Agregar" }));

    await waitFor(() =>
      expect(showMessage).toHaveBeenCalledWith(
        "Quien tiene un cargo es miembro",
      ),
    );
    expect(onAdded).not.toHaveBeenCalled();
    expect(close).not.toHaveBeenCalled();
  });

  it("marks the state as required, without the note of a longer form", () => {
    open();

    expect(
      screen.getByRole("combobox", { name: "Estado en Jóvenes" }),
    ).toHaveAttribute("aria-required", "true");
    expect(screen.queryByText(/son obligatorios/)).not.toBeInTheDocument();
  });

  it("stays closed without a person", () => {
    render(
      <AddToNodeDialog
        person={null}
        nodeId="n1"
        nodeName="Jóvenes"
        close={close}
        onAdded={onAdded}
      />,
    );

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("closes with the X without adding the person", async () => {
    const user = userEvent.setup();
    open();

    await user.click(screen.getByRole("button", { name: "Cerrar" }));

    expect(close).toHaveBeenCalledOnce();
    expect(api.put).not.toHaveBeenCalled();
  });
});
