import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { notifyDataChanged } from "@/app/(hooks)/dataChanged";
import Calendar from "./Calendar";

type Source = (
  info: { start: Date; end: Date },
  success: (events: { title: string }[]) => void,
  failure: (error: unknown) => void,
) => Promise<unknown>;

type CalendarProps = {
  events: Source;
  loading?: (loading: boolean) => void;
  datesSet?: (info: { view: { title: string } }) => void;
  headerToolbar?: unknown;
  allDaySlot?: boolean;
  selectAllow?: unknown;
  select?: (selection: object) => void;
};

// The calendar shows once the page has mounted.
const flush = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve));
  });
const renderCalendar = async (ui: React.ReactElement) => {
  const result = render(ui);
  await flush();
  return result;
};

const calendar = vi.hoisted(() => ({
  sources: [] as Source[],
  props: undefined as CalendarProps | undefined,
  loading: undefined as ((loading: boolean) => void) | undefined,
  refetchEvents: vi.fn(),
  prev: vi.fn(),
  next: vi.fn(),
  today: vi.fn(),
  getEvents: vi.fn(),
}));

vi.mock("@fullcalendar/react", async () => {
  const react = await import("react");
  return {
    default: react.forwardRef(function FullCalendarMock(
      props: CalendarProps,
      ref: React.Ref<{
        getApi: () => Record<
          "refetchEvents" | "prev" | "next" | "today",
          () => void
        >;
      }>,
    ) {
      calendar.sources.push(props.events);
      calendar.props = props;
      calendar.loading = props.loading;
      react.useImperativeHandle(ref, () => ({
        getApi: () => ({
          refetchEvents: calendar.refetchEvents,
          prev: calendar.prev,
          next: calendar.next,
          today: calendar.today,
        }),
      }));
      return null;
    }),
  };
});
vi.mock("@fullcalendar/react/interaction", () => ({ default: {} }));
vi.mock("@fullcalendar/react/timegrid", () => ({ default: {} }));
vi.mock("@fullcalendar/react/list", () => ({ default: {} }));
vi.mock("@fullcalendar/react/themes/classic", () => ({ default: {} }));
vi.mock("@fullcalendar/react/locales/es", () => ({ default: {} }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/app/(api)/generated", () => ({
  getEvents: (...args: unknown[]) => calendar.getEvents(...args),
}));

beforeEach(() => {
  calendar.sources = [];
  calendar.props = undefined;
  calendar.loading = undefined;
  calendar.refetchEvents.mockReset();
  calendar.prev.mockReset();
  calendar.next.mockReset();
  calendar.today.mockReset();
  calendar.getEvents.mockReset();
});
afterEach(cleanup);

describe("Calendar", () => {
  it("loads the events again when something else changed the data", async () => {
    await renderCalendar(<Calendar organizationId="n1" onSelect={vi.fn()} />);
    expect(calendar.refetchEvents).not.toHaveBeenCalled();

    act(() => notifyDataChanged());

    expect(calendar.refetchEvents).toHaveBeenCalledOnce();
  });

  it("does not ask for the events again when the page renders again", async () => {
    const { rerender } = await renderCalendar(
      <Calendar organizationId="n1" onSelect={vi.fn()} />,
    );

    // The page renders again (for example, when the dialog to add an event
    // opens) and hands the calendar a new function.
    rerender(<Calendar organizationId="n1" onSelect={vi.fn()} />);

    expect(calendar.sources.length).toBeGreaterThan(0);
    expect(new Set(calendar.sources).size).toBe(1);
  });

  it("does ask again when it is another node", async () => {
    const { rerender } = await renderCalendar(
      <Calendar organizationId="n1" onSelect={vi.fn()} />,
    );

    rerender(<Calendar organizationId="n2" onSelect={vi.fn()} />);

    expect(new Set(calendar.sources).size).toBe(2);
  });

  it("loads the events of the node in the range and marks where they come from", async () => {
    calendar.getEvents.mockResolvedValue([
      { id: "e1", title: "Culto", organization: { id: "n1", name: "Sede" } },
    ]);
    await renderCalendar(<Calendar organizationId="n1" onSelect={vi.fn()} />);
    const start = new Date(2030, 0, 1);
    const end = new Date(2030, 0, 8);
    const success = vi.fn();

    await calendar.sources[0]?.({ start, end }, success, vi.fn());

    expect(calendar.getEvents).toHaveBeenCalledWith({
      organizationId: "n1",
      start,
      end,
    });
    expect(success.mock.calls[0]?.[0]).toMatchObject([{ title: "Culto" }]);
  });

  it("reports the failure to the calendar", async () => {
    calendar.getEvents.mockRejectedValue(new Error("500"));
    await renderCalendar(<Calendar organizationId="n1" onSelect={vi.fn()} />);
    const failure = vi.fn();

    await calendar.sources[0]?.(
      { start: new Date(), end: new Date() },
      vi.fn(),
      failure,
    );

    expect(failure).toHaveBeenCalledOnce();
  });

  it("shows a progress bar while the calendar loads the events", async () => {
    await renderCalendar(<Calendar organizationId="n1" onSelect={vi.fn()} />);
    expect(screen.queryByRole("progressbar")).toBeNull();

    calendar.loading?.(true);
    await flush();
    expect(
      screen.getByRole("progressbar", { name: "Cargando eventos" }),
    ).toBeTruthy();

    calendar.loading?.(false);
    await flush();
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("asks for the events again only when the key changes, as after adding one", async () => {
    const { rerender } = await renderCalendar(
      <Calendar organizationId="n1" onSelect={vi.fn()} refreshKey={0} />,
    );
    expect(calendar.refetchEvents).not.toHaveBeenCalled();

    rerender(
      <Calendar organizationId="n1" onSelect={vi.fn()} refreshKey={0} />,
    );
    expect(calendar.refetchEvents).not.toHaveBeenCalled();

    rerender(
      <Calendar organizationId="n1" onSelect={vi.fn()} refreshKey={1} />,
    );
    expect(calendar.refetchEvents).toHaveBeenCalledOnce();
  });

  it("lets the user pick several days and passes on the all-day choice", async () => {
    const onSelect = vi.fn();
    await renderCalendar(<Calendar organizationId="n1" onSelect={onSelect} />);
    const start = new Date(2026, 9, 23);
    const end = new Date(2026, 9, 26);

    expect(calendar.props?.selectAllow).toBeUndefined();
    expect(calendar.props?.allDaySlot).toBe(true);
    calendar.props?.select?.({ start, end, allDay: true, jsEvent: null });

    expect(onSelect).toHaveBeenCalledWith({
      start,
      end,
      allDay: true,
      jsEvent: null,
    });
  });

  it("moves through the days with its own buttons and shows the range", async () => {
    const user = userEvent.setup();
    await renderCalendar(<Calendar organizationId="n1" onSelect={vi.fn()} />);

    expect(calendar.props?.headerToolbar).toBe(false);
    calendar.props?.datesSet?.({ view: { title: "2 – 8 nov 2026" } });
    await flush();
    expect(screen.getByText("2 – 8 nov 2026")).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Siguiente" }));
    await user.click(screen.getByRole("button", { name: "Anterior" }));
    await user.click(screen.getByRole("button", { name: "Hoy" }));

    expect(calendar.next).toHaveBeenCalledOnce();
    expect(calendar.prev).toHaveBeenCalledOnce();
    expect(calendar.today).toHaveBeenCalledOnce();
  });

  it("tells how to add an event and has a button to do it", async () => {
    const user = userEvent.setup();
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: true,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    const onSelect = vi.fn();
    await renderCalendar(<Calendar organizationId="n1" onSelect={onSelect} />);

    expect(screen.getByText(/arrastra sobre el calendario/i)).toBeTruthy();
    const add = screen.getByRole("button", { name: "Agregar evento" });
    // The same pill as the other «Agregar» buttons (AddButton).
    expect(add).toHaveStyle({ borderRadius: "999px" });
    await user.click(add);

    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({ jsEvent: null }),
    );
  });
});
