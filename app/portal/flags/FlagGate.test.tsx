import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { FlagGate } from "./FlagGate";
import { FlagsProvider } from "./FlagsProvider";

const dialog = (values: Record<string, boolean>) =>
  render(
    <FlagsProvider values={values}>
      <FlagGate flag="release_new_dialog">
        <p>Nuevo diálogo</p>
      </FlagGate>
    </FlagsProvider>,
  );

describe("FlagGate", () => {
  afterEach(cleanup);

  it("shows its children when the flag is on", () => {
    dialog({ release_new_dialog: true });
    expect(screen.getByText("Nuevo diálogo")).toBeInTheDocument();
  });

  it("hides them when the flag is off", () => {
    dialog({ release_new_dialog: false });
    expect(screen.queryByText("Nuevo diálogo")).not.toBeInTheDocument();
  });

  it("hides them when the flag is unknown or there is no provider", () => {
    dialog({});
    render(
      <FlagGate flag="release_new_dialog">
        <p>Sin proveedor</p>
      </FlagGate>,
    );
    expect(screen.queryByText("Nuevo diálogo")).not.toBeInTheDocument();
    expect(screen.queryByText("Sin proveedor")).not.toBeInTheDocument();
  });
});
