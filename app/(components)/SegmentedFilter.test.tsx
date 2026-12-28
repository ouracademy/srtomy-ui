import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SegmentedFilter } from "./SegmentedFilter";

afterEach(cleanup);

const options = [
  { value: "all", label: "Todos" },
  { value: "members", label: "Miembros" },
] as const;

const renderFilter = (onChange = vi.fn()) => {
  render(
    <SegmentedFilter
      label="Estado"
      value="all"
      options={options}
      onChange={onChange}
    />,
  );
  return onChange;
};

describe("SegmentedFilter", () => {
  it("is a named group whose pressed button is the value", () => {
    renderFilter();

    expect(screen.getByRole("group", { name: "Estado" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Todos" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Miembros" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("reports the option picked, and not a click on the pressed one", async () => {
    const user = userEvent.setup();
    const onChange = renderFilter();

    await user.click(screen.getByRole("button", { name: "Todos" }));
    expect(onChange).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Miembros" }));
    expect(onChange).toHaveBeenCalledExactlyOnceWith("members");
  });
});
