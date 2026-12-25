import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApprovalCard, type ApprovalPart } from "./ApprovalCard";

const create: ApprovalPart = {
  toolName: "post_events",
  approval: {
    id: "ap-1",
    requestReason: "Crear evento:\nNombre: Ensayo de alabanza",
  },
};

describe("ApprovalCard", () => {
  afterEach(cleanup);

  it("shows only the server's words, a line per datum", () => {
    render(<ApprovalCard part={create} onRespond={vi.fn()} busy={false} />);

    const text = screen.getByText(/Crear evento:/);
    expect(text.textContent).toBe("Crear evento:\nNombre: Ensayo de alabanza");
    expect(text).toHaveStyle({ whiteSpace: "pre-line" });
  });

  it("confirms", async () => {
    const user = userEvent.setup();
    const onRespond = vi.fn();
    render(<ApprovalCard part={create} onRespond={onRespond} busy={false} />);

    await user.click(screen.getByRole("button", { name: "Confirmar" }));

    expect(onRespond).toHaveBeenCalledWith("ap-1", true);
  });

  it("cancels", async () => {
    const user = userEvent.setup();
    const onRespond = vi.fn();
    render(<ApprovalCard part={create} onRespond={onRespond} busy={false} />);

    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(onRespond).toHaveBeenCalledWith("ap-1", false);
  });

  it("marks a deletion as dangerous and irreversible", () => {
    render(
      <ApprovalCard
        part={{
          toolName: "delete_people_id",
          approval: {
            id: "ap-2",
            requestReason: "Eliminar a Ana Díaz\nNo se puede deshacer.",
          },
        }}
        onRespond={vi.fn()}
        busy={false}
      />,
    );

    expect(
      screen.getByRole("group", { name: "Confirmar eliminación" }),
    ).toHaveTextContent("No se puede deshacer.");
  });

  it("locks both buttons once answered and keeps the chosen one busy", async () => {
    const user = userEvent.setup();
    const onRespond = vi.fn();
    render(
      <ApprovalCard
        part={{ ...create, approval: { ...create.approval, approved: true } }}
        onRespond={onRespond}
        busy
      />,
    );

    const confirm = screen.getByRole("button", { name: "Confirmar" });
    expect(confirm).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled();
    expect(confirm.querySelector('[role="progressbar"]')).not.toBeNull();
    await expect(user.click(confirm)).rejects.toThrow(/pointer-events/);
    expect(onRespond).not.toHaveBeenCalled();
  });

  it("stops spinning when the request is over without an answer", () => {
    render(
      <ApprovalCard
        part={{ ...create, approval: { ...create.approval, approved: true } }}
        onRespond={vi.fn()}
        busy={false}
      />,
    );

    const confirm = screen.getByRole("button", { name: "Confirmar" });
    expect(confirm).toBeDisabled();
    expect(confirm.querySelector('[role="progressbar"]')).toBeNull();
  });
});
