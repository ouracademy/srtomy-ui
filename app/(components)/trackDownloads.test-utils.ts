import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

/**
 * Registers the hooks that stub the browser's save-a-file path and returns the
 * list of file names it was asked to save (emptied before each test). Call it
 * at the top of a test file.
 */
export function trackDownloads(): string[] {
  const saved: string[] = [];
  beforeEach(() => {
    saved.length = 0;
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
  return saved;
}

/**
 * The two tests every export button shares: it is hidden while the flag is
 * off and for whoever cannot see the people.
 */
export function itHidesTheExportWithoutFlagOrPermission(
  renderButton: (flagOn: boolean) => unknown,
  withoutPermission: () => void,
) {
  const button = () =>
    screen.queryByRole("button", { name: "Exportar a Excel" });

  it("is not there while the flag is off", () => {
    renderButton(false);
    expect(button()).not.toBeInTheDocument();
  });

  it("is not there for whoever cannot see the people", () => {
    withoutPermission();
    renderButton(true);
    expect(button()).not.toBeInTheDocument();
  });
}
