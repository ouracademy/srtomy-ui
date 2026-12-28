import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EventPlacePopover } from "./EventPlacePopover";
import {
  itBehavesLikeAnEventCard,
  oneOff,
  openCard,
  putEventsById,
  resetCardTests,
  series,
  type Person,
} from "./eventCard.test-utils";

const VENUE = "Jr. Los Olivos 456, Lima";
const PLACE = "Av. Arequipa 1234, Lima";

vi.mock("@/app/(api)/generated", () => ({
  putEventsById: (...args: unknown[]) => putEventsById(...args),
  useGetOrganizationsById: () => ({ data: { address: VENUE } }),
}));

resetCardTests();

const withPlace = { ...oneOff, address: PLACE };

const place = () =>
  screen.getByRole<HTMLInputElement>("combobox", { name: "Lugar" });

const typePlace = async (user: Person, text: string) => {
  await user.clear(place());
  await user.type(place(), text);
};

describe("EventPlacePopover", () => {
  itBehavesLikeAnEventCard({
    Card: EventPlacePopover,
    name: "Cambiar el lugar",
    change: (user) => typePlace(user, "Salón principal"),
  });

  it("asks only for the place, with the sede at hand", () => {
    openCard(EventPlacePopover, withPlace);

    expect(place()).toHaveValue(PLACE);
    expect(
      screen.getByRole("button", {
        name: `Usar la dirección de la sede: ${VENUE}`,
      }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Fecha" })).toBeNull();
    expect(screen.queryByRole("group", { name: "Hora de inicio" })).toBeNull();
  });

  it("changes a wrong address for another one", async () => {
    const { user, saved } = openCard(EventPlacePopover, withPlace);

    await typePlace(user, "Calle Nueva 99");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(saved).toHaveBeenCalledOnce());
    expect(putEventsById.mock.calls[0]?.[1].address).toBe("Calle Nueva 99");
  });

  it("takes the address of the sede", async () => {
    const { user, saved } = openCard(EventPlacePopover, withPlace);

    await user.click(
      screen.getByRole("button", {
        name: `Usar la dirección de la sede: ${VENUE}`,
      }),
    );
    expect(place()).toHaveValue(VENUE);
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(saved).toHaveBeenCalledOnce());
    expect(putEventsById.mock.calls[0]?.[1].address).toBe(VENUE);
    expect(
      screen.queryByRole("button", { name: /Usar la dirección de la sede/ }),
    ).toBeNull();
  });

  it("does not offer the sede when the place already is its address", () => {
    openCard(EventPlacePopover, { ...oneOff, address: VENUE });

    expect(
      screen.queryByRole("button", { name: /Usar la dirección de la sede/ }),
    ).toBeNull();
  });

  it("leaves the event without a place, and the place can be written again before saving", async () => {
    const { user, saved } = openCard(EventPlacePopover, withPlace);

    await user.click(screen.getByRole("button", { name: "Quitar lugar" }));
    expect(place()).toHaveValue("");
    expect(screen.queryByRole("button", { name: "Quitar lugar" })).toBeNull();
    expect(putEventsById).not.toHaveBeenCalled();

    await typePlace(user, "Otro salón");
    await user.click(screen.getByRole("button", { name: "Quitar lugar" }));
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(saved).toHaveBeenCalledOnce());
    expect(putEventsById.mock.calls[0]?.[1].address).toBe("");
  });

  it("offers no way to remove a place that the event does not have", () => {
    openCard(EventPlacePopover, oneOff);

    expect(screen.queryByRole("button", { name: "Quitar lugar" })).toBeNull();
  });

  it("tells a series that the place reaches the events it picks", () => {
    openCard(EventPlacePopover, { ...series, address: PLACE });

    expect(
      screen.getByText("Se repite: al guardar eliges a cuáles eventos aplica."),
    ).toBeInTheDocument();
  });
});

describe("EventPlacePopover required fields", () => {
  it("has none: the event may have no place", () => {
    openCard(EventPlacePopover, oneOff);

    expect(screen.getByRole("combobox", { name: "Lugar" })).not.toBeRequired();
    expect(screen.queryByText(/son obligatorios/)).not.toBeInTheDocument();
  });
});
