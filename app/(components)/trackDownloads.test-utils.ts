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

/** The test every export button shares: it is hidden for whoever cannot see the people. */
export function itHidesTheExportWithoutPermission(
  renderButton: () => unknown,
  withoutPermission: () => void,
) {
  it("is not there for whoever cannot see the people", () => {
    withoutPermission();
    renderButton();
    expect(
      screen.queryByRole("button", { name: "Exportar a Excel" }),
    ).not.toBeInTheDocument();
  });
}
