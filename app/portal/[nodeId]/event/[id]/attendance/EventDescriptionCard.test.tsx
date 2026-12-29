import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { EventResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { EventDescriptionCard } from "./EventDescriptionCard";
import { oneOff, renderInForm } from "./eventEditor.test-utils";

// The test utilities bring the edit mode, which saves through the API.
vi.mock("@/app/(api)/generated", () => ({}));

afterEach(cleanup);

const TEXT = "Tres días de enseñanza sobre Romanos.";

const show = (
  event: EventResponse,
  { canEdit = true, editing = false } = {},
) => {
  const onEdit = vi.fn();
  const form = renderInForm(
    <EventDescriptionCard
      event={event}
      canEdit={canEdit}
      editing={editing}
      onEdit={onEdit}
    />,
    event,
  );
  return { ...form, onEdit };
};

describe("EventDescriptionCard", () => {
  it("names the description with its own title, and only reads it", () => {
    show({ ...oneOff, description: TEXT });

    const card = screen.getByRole("region", { name: "Descripción" });
    expect(card).toHaveTextContent(TEXT);
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("keeps the line breaks of the text", () => {
    show({ ...oneOff, description: "Primera línea\nSegunda línea" });

    expect(screen.getByText(/Primera línea/)).toHaveStyle({
      whiteSpace: "pre-line",
    });
  });

  it("shows nothing to who cannot edit when there is no description", () => {
    show({ ...oneOff, description: "  " }, { canEdit: false });

    expect(screen.queryByRole("region", { name: "Descripción" })).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("offers to add one when there is none, and that starts the edit on it", async () => {
    const { user, onEdit } = show({ ...oneOff, description: undefined });

    await user.click(
      screen.getByRole("button", { name: "Agregar descripción" }),
    );

    expect(onEdit).toHaveBeenCalledWith("description");
  });

  it("is a field of the form while the screen is edited, which starts with the text", () => {
    show({ ...oneOff, description: TEXT }, { editing: true });

    expect(screen.getByRole("textbox", { name: "Descripción" })).toHaveValue(
      TEXT,
    );
  });

  it("writes in the form while the screen is edited, without saving", async () => {
    const { user, values } = show(oneOff, { editing: true });

    await user.type(
      screen.getByRole("textbox", { name: "Descripción" }),
      "Para jóvenes",
    );

    expect(values().description).toBe("Para jóvenes");
  });
});
