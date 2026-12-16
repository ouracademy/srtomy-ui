import { vi } from "vitest";

/**
 * Stubs the browser's save-a-file path for a unit test and returns the list of
 * file names it was asked to save. Call it from `beforeEach`; it needs
 * `vi.restoreAllMocks()` in `afterEach`.
 */
export function trackDownloads(): string[] {
  const saved: string[] = [];
  URL.createObjectURL = vi.fn(() => "blob:local");
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    saved.push(this.download);
  });
  return saved;
}
