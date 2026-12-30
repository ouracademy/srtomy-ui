import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ExcelExportButton } from "./ExcelExportButton";
import { SnackbarContext } from "./SnackbarContext";

// What the browser was asked to save.
let saved: string[] = [];

beforeEach(() => {
  saved = [];
  URL.createObjectURL = vi.fn(() => "blob:local");
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    saved.push(this.download);
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const showMessage = vi.fn();

const renderButton = (
  file: () => Promise<Uint8Array>,
  isExplained?: (error: unknown) => boolean,
) =>
  render(
    <SnackbarContext.Provider value={{ message: "", showMessage }}>
      <ExcelExportButton
        fileName={() => "personas-central-2026-12-14.xlsx"}
        file={file}
        isExplained={isExplained}
      />
    </SnackbarContext.Provider>,
  );

describe("ExcelExportButton", () => {
  it("downloads the file it was given under its name", async () => {
    renderButton(async () => new Uint8Array([1, 2, 3]));

    await userEvent.click(
      screen.getByRole("button", { name: "Exportar a Excel" }),
    );

    await waitFor(() =>
      expect(saved).toEqual(["personas-central-2026-12-14.xlsx"]),
    );
  });

  it("is a download icon whose name shows in a tooltip", async () => {
    renderButton(async () => new Uint8Array([1]));
    const button = screen.getByRole("button", { name: "Exportar a Excel" });

    expect(button).not.toHaveTextContent("Exportar a Excel");
    await userEvent.hover(button);

    expect(await screen.findByRole("tooltip")).toHaveTextContent(
      "Exportar a Excel",
    );
  });

  it("cannot be pressed again while the export runs", async () => {
    let finish: (bytes: Uint8Array) => void = () => undefined;
    const file = vi.fn(
      () =>
        new Promise<Uint8Array>((resolve) => {
          finish = resolve;
        }),
    );
    renderButton(file);
    const button = screen.getByRole("button", { name: "Exportar a Excel" });

    await userEvent.click(button);
    await waitFor(() => expect(button).toBeDisabled());
    // A second press, even forced past the disabled state, does nothing.
    await userEvent.setup({ pointerEventsCheck: 0 }).click(button);
    finish(new Uint8Array([1]));

    await waitFor(() => expect(button).toBeEnabled());
    expect(file).toHaveBeenCalledTimes(1);
    expect(saved).toHaveLength(1);
  });

  it("stays quiet for an error that is already explained", async () => {
    const failure = new Error("402");
    const isExplained = vi.fn(() => true);
    showMessage.mockClear();
    renderButton(() => Promise.reject(failure), isExplained);
    const button = screen.getByRole("button", { name: "Exportar a Excel" });

    await userEvent.click(button);

    await waitFor(() => expect(isExplained).toHaveBeenCalledWith(failure));
    await waitFor(() => expect(button).toBeEnabled());
    expect(showMessage).not.toHaveBeenCalled();
    expect(saved).toEqual([]);
  });

  it("says so when the data cannot be read, and saves nothing", async () => {
    renderButton(() => Promise.reject(new Error("403")));

    await userEvent.click(
      screen.getByRole("button", { name: "Exportar a Excel" }),
    );

    await waitFor(() =>
      expect(showMessage).toHaveBeenCalledWith(
        "No se pudo exportar. Intente de nuevo.",
      ),
    );
    expect(saved).toEqual([]);
  });
});
