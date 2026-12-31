import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import UnknownNodePage from "./page";

const notFound = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ notFound }));

afterEach(cleanup);

describe("an address of a node that no screen answers", () => {
  it("is not found", () => {
    render(<UnknownNodePage />);

    expect(notFound).toHaveBeenCalled();
  });
});
