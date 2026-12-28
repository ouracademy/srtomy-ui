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

  it("brings the chosen option into sight when it starts outside", () => {
    const at = (left: number, right: number) => ({ left, right }) as DOMRect;
    const rect = vi
      .spyOn(Element.prototype, "getBoundingClientRect")
      .mockImplementation(function (this: Element) {
        return this.textContent === "Miembros" ? at(300, 420) : at(0, 350);
      });
    render(
      <SegmentedFilter
        label="Estado"
        value="members"
        options={options}
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByRole("group", { name: "Estado" }).scrollLeft).toBe(70);
    rect.mockRestore();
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
