import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FormContainer, useForm } from "react-hook-form-mui";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EventPlaceField, EventSpeakersField } from "./EventPlaceAndSpeakers";

const api = vi.hoisted(() => ({ address: undefined as string | undefined }));

vi.mock("@/app/(api)/generated", () => ({
  useGetOrganizationsById: () => ({
    data: api.address ? { address: api.address } : undefined,
  }),
  useGetPeople: () => ({
    data: {
      content: [
        { id: "p1", firstName: "Paul", lastName: "Ricoeur" },
        { id: "p2", firstName: "Hans", lastName: "Gadamer" },
      ],
    },
  }),
}));

afterEach(() => {
  cleanup();
  api.address = undefined;
});

type Values = { address?: string; speakers: { id: string; label: string }[] };

const Harness = ({
  values,
  submit,
  editable,
  speakers = false,
}: Readonly<{
  values: Values;
  submit: (values: Values) => void;
  editable?: boolean;
  speakers?: boolean;
}>) => {
  const formContext = useForm({ defaultValues: values });
  return (
    <FormContainer formContext={formContext} onSuccess={submit}>
      {speakers ? (
        <EventSpeakersField nodeId="n1" />
      ) : (
        <EventPlaceField nodeId="n1" editable={editable} />
      )}
      <button type="submit">Guardar</button>
    </FormContainer>
  );
};

const empty: Values = { address: "", speakers: [] };

describe("EventPlaceField", () => {
  it("saves the place that is typed", async () => {
    const user = userEvent.setup();
    const submit = vi.fn();
    render(<Harness values={empty} submit={submit} />);

    await user.type(screen.getByLabelText("Lugar"), "Sede central");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(submit).toHaveBeenCalledOnce());
    expect(submit.mock.calls[0]?.[0].address).toBe("Sede central");
  });

  it("offers the address of the sede and fills the place with it", async () => {
    api.address = "Av. Lima 123";
    const user = userEvent.setup();
    const submit = vi.fn();
    render(<Harness values={empty} submit={submit} />);

    await user.click(
      screen.getByRole("button", {
        name: "Usar la dirección de la sede: Av. Lima 123",
      }),
    );

    expect(screen.getByLabelText("Lugar")).toHaveValue("Av. Lima 123");
    expect(
      screen.queryByRole("button", { name: /Usar la dirección de la sede/ }),
    ).toBeNull();
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(submit).toHaveBeenCalledOnce());
    expect(submit.mock.calls[0]?.[0].address).toBe("Av. Lima 123");
  });

  it("does not offer the address of the sede when there is none or it is read only", () => {
    render(<Harness values={empty} submit={vi.fn()} />);
    expect(
      screen.queryByRole("button", { name: /Usar la dirección de la sede/ }),
    ).toBeNull();
    cleanup();

    api.address = "Av. Lima 123";
    render(<Harness values={empty} submit={vi.fn()} editable={false} />);
    expect(
      screen.queryByRole("button", { name: /Usar la dirección de la sede/ }),
    ).toBeNull();
  });
});

describe("EventSpeakersField", () => {
  it("saves the speakers picked among the people", async () => {
    const user = userEvent.setup();
    const submit = vi.fn();
    render(<Harness values={empty} submit={submit} speakers />);

    await user.click(screen.getByLabelText("Ponentes"));
    await user.click(await screen.findByRole("option", { name: /Ricoeur/ }));
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(submit).toHaveBeenCalledOnce());
    expect(submit.mock.calls[0]?.[0].speakers).toEqual([
      { id: "p1", label: "Paul Ricoeur" },
    ]);
  });

  it("has no title of its own, but is still named for screen readers", () => {
    render(<Harness values={empty} submit={vi.fn()} speakers />);

    expect(screen.getByRole("combobox", { name: "Ponentes" })).toBeVisible();
    expect(screen.queryByText("Ponentes")).toBeNull();
  });

  it("shows a speaker that is not among the people listed, with their initials", () => {
    render(
      <Harness
        values={{ ...empty, speakers: [{ id: "p9", label: "María García" }] }}
        submit={vi.fn()}
        speakers
      />,
    );

    const chip = screen.getByText("María García").closest(".MuiChip-root");
    expect(chip).toHaveTextContent("MG");
  });
});
