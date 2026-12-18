import {
  DatePicker,
  LocalizationProvider,
  TimePicker,
} from "@mui/x-date-pickers";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pickerAsDialog } from "./pickerAsDialog";

// A computer with a mouse, where a picker would open as a pop-up: the browser
// says "no" to the dialog mode the setting asks for, and "yes" to the rest.
const pointerFine = (query: string) => ({
  matches: query !== pickerAsDialog.desktopModeMediaQuery,
  media: query,
  addEventListener: () => {},
  removeEventListener: () => {},
  addListener: () => {},
  removeListener: () => {},
  onchange: null,
  dispatchEvent: () => false,
});

const original = window.matchMedia;
beforeEach(() => {
  window.matchMedia = pointerFine as unknown as typeof window.matchMedia;
});
afterEach(() => {
  window.matchMedia = original;
  cleanup();
});

const inProvider = (picker: React.ReactElement) =>
  render(
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      {picker}
    </LocalizationProvider>,
  );

describe("pickerAsDialog", () => {
  it("opens a clock as a dialog with its buttons, and the hours can still be typed", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    inProvider(
      <TimePicker
        {...pickerAsDialog}
        ampm
        label="Hora"
        value={new Date(2026, 1, 2, 15, 0)}
        onChange={onChange}
      />,
    );

    await user.click(screen.getAllByRole("spinbutton", { name: "Hours" })[0]!);
    expect(screen.queryByRole("dialog")).toBeNull();
    await user.keyboard("{ArrowUp}");
    expect(onChange).toHaveBeenCalledOnce();

    await user.click(screen.getByRole("button", { name: /Choose time/ }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "OK" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
  });

  it("opens a calendar as a dialog, and picking a day closes it", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    inProvider(
      <DatePicker
        {...pickerAsDialog}
        label="Fecha"
        value={new Date(2026, 1, 2)}
        onChange={onChange}
      />,
    );

    await user.click(screen.getByRole("button", { name: /Choose date/ }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.click(screen.getByRole("gridcell", { name: "10" }));

    expect(onChange).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});
