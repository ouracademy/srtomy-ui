import { describe, expect, it } from "vitest";

import {
  comment,
  MARKER,
  opens,
  pick,
  routeOf,
  routesReached,
  screens,
  shots,
  type Spec,
  visits,
} from "./evidence.mjs";

const spec = (file: string, line: number, tags: string[] = []): Spec => ({
  file,
  line,
  title: `prueba ${line}`,
  tags,
});

describe("pick", () => {
  it("takes the tests tagged @captura", () => {
    const suites = [
      {
        specs: [
          spec("events.spec.ts", 10),
          spec("events.spec.ts", 30, ["story", "captura"]),
        ],
        suites: [{ specs: [spec("people.spec.ts", 5, ["captura"])] }],
      },
    ];

    expect(pick(suites)).toEqual([
      "tests/events.spec.ts:30",
      "tests/people.spec.ts:5",
    ]);
  });

  it("takes the first test of each file when none is tagged", () => {
    const suites = [
      { specs: [spec("people.spec.ts", 20), spec("people.spec.ts", 8)] },
      { specs: [spec("events.spec.ts", 12)] },
    ];

    expect(pick(suites)).toEqual([
      "tests/events.spec.ts:12",
      "tests/people.spec.ts:8",
    ]);
  });

  it("never takes more than two", () => {
    const suites = [
      {
        specs: [
          spec("a.spec.ts", 1, ["captura"]),
          spec("a.spec.ts", 2, ["captura"]),
          spec("a.spec.ts", 3, ["captura"]),
        ],
      },
    ];

    expect(pick(suites)).toHaveLength(2);
  });

  it("takes nothing from an empty list", () => {
    expect(pick([])).toEqual([]);
  });

  it("given goto lines, takes the story or journey test around each one", () => {
    const suites = [
      {
        specs: [
          spec("events.spec.ts", 10, ["story"]),
          spec("events.spec.ts", 30, ["story"]),
          spec("events.spec.ts", 50, ["smoke"]),
          spec("people.spec.ts", 5, ["captura", "story"]),
        ],
      },
    ];

    expect(
      pick(suites, 2, ["tests/events.spec.ts:55", "tests/people.spec.ts:2"]),
    ).toEqual(["tests/events.spec.ts:30", "tests/people.spec.ts:5"]);
  });
});

describe("routeOf", () => {
  it("turns a page into its route, without groups and with dynamic segments", () => {
    expect(
      routeOf("app/portal/[nodeId]/event/[id]/attendance/page.tsx"),
    ).toEqual({
      segments: ["portal", "*", "event", "*", "attendance"],
      prefix: false,
    });
    expect(routeOf("app/(marketing)/[...slug]/page.tsx")).toEqual({
      segments: ["**"],
      prefix: false,
    });
  });

  it("makes a layout wrap every route below it", () => {
    expect(routeOf("app/portal/layout.tsx")).toEqual({
      segments: ["portal"],
      prefix: true,
    });
  });

  it("gives nothing for a file that is not a route", () => {
    expect(routeOf("app/portal/EventHero.tsx")).toBeUndefined();
    expect(routeOf("tests/page.ts")).toBeUndefined();
  });
});

describe("routesReached", () => {
  const modules = [
    {
      source: "app/portal/[id]/page.tsx",
      dependencies: [{ resolved: "app/portal/[id]/Hero.tsx" }],
    },
    {
      source: "app/portal/[id]/Hero.tsx",
      dependencies: [{ resolved: "app/(components)/Chip.tsx" }],
    },
    {
      source: "app/(components)/Chip.test.tsx",
      dependencies: [{ resolved: "app/(components)/Chip.tsx" }],
    },
  ];

  it("follows the imports from a changed file up to the pages", () => {
    expect(routesReached(modules, ["app/(components)/Chip.tsx"])).toEqual([
      { segments: ["portal", "*"], prefix: false },
    ]);
  });

  it("ignores changed tests and files outside app", () => {
    expect(
      routesReached(modules, ["app/(components)/Chip.test.tsx", "README.md"]),
    ).toEqual([]);
  });
});

describe("visits and opens", () => {
  const content = [
    'test("a", async ({ page }) => {',
    "  await page.goto(`/portal/${NODE_ID}/event/${id}/attendance?tab=1`);",
    '  await page.goto("/");',
    "  await page.goto(link);",
    "});",
  ].join("\n");

  it("reads each page a test opens, by line", () => {
    expect(visits(content)).toEqual([
      { line: 2, segments: ["portal", "*", "event", "*", "attendance"] },
      { line: 3, segments: [] },
    ]);
  });

  it("matches a page exactly, and a layout's routes below it", () => {
    const page = { segments: ["portal", "*", "event"], prefix: false };
    expect(opens(page, ["portal", "*", "event"])).toBe(true);
    expect(opens(page, ["portal", "*", "event", "*"])).toBe(false);
    expect(opens(page, ["portal", "me", "event"])).toBe(true);
    expect(
      opens({ segments: ["portal", "me"], prefix: false }, ["portal", "*"]),
    ).toBe(false);
    expect(opens({ segments: [], prefix: true }, ["portal"])).toBe(true);
  });
});

describe("screens", () => {
  const story = (gotos: string[]) =>
    ['test("x @story", async ({ page }) => {', ...gotos, "});"].join("\n");
  const route = { segments: ["portal", "*"], prefix: false };

  it("gives the first goto of each story file that opens a route, most visits first", () => {
    const files = [
      {
        path: "tests/a.spec.ts",
        content: story(['  await page.goto("/portal/${x}");']),
      },
      {
        path: "tests/b.spec.ts",
        content: story([
          '  await page.goto("/");',
          "  await page.goto(`/portal/${x}`);",
          "  await page.goto(`/portal/${y}`);",
        ]),
      },
      {
        path: "tests/smoke.spec.ts",
        content:
          'test("y @smoke", async ({ page }) => {\n  await page.goto(`/portal/${x}`);\n});',
      },
    ];

    expect(screens([route], files)).toEqual([
      "tests/b.spec.ts:3",
      "tests/a.spec.ts:2",
    ]);
  });
});

describe("shots", () => {
  it("keeps the screenshot of the last attempt, with the title without tags", () => {
    const suites = [
      {
        specs: [
          {
            ...spec("people.spec.ts", 8),
            title: "registra a una persona @captura",
            tests: [
              {
                results: [
                  {
                    status: "failed",
                    attachments: [{ name: "screenshot", path: "/a.png" }],
                  },
                  {
                    status: "passed",
                    attachments: [
                      { name: "trace", path: "/trace.zip" },
                      { name: "screenshot", path: "/b.png" },
                    ],
                  },
                ],
              },
            ],
          },
          { ...spec("people.spec.ts", 30), tests: [{ results: [] }] },
        ],
      },
    ];

    expect(shots(suites)).toEqual([
      { title: "registra a una persona", path: "/b.png" },
    ]);
  });
  it("puts the steps a test attaches before its final screen, in order", () => {
    const suites = [
      {
        specs: [
          {
            ...spec("people.spec.ts", 8),
            title: "exporta a las personas @captura",
            tests: [
              {
                results: [
                  {
                    status: "passed",
                    attachments: [
                      {
                        name: "captura: la lista con el botón",
                        path: "/1.png",
                      },
                      { name: "trace", path: "/trace.zip" },
                      { name: "captura:el archivo bajado", body: "aGk=" },
                      { name: "screenshot", path: "/fin.png" },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ];

    expect(shots(suites)).toEqual([
      { title: "la lista con el botón", path: "/1.png" },
      { title: "el archivo bajado", body: "aGk=" },
      { title: "exporta a las personas", path: "/fin.png" },
    ]);
  });

  it("ignores an attached step with no picture", () => {
    const suites = [
      {
        specs: [
          {
            ...spec("people.spec.ts", 8),
            tests: [
              {
                results: [
                  {
                    status: "passed",
                    attachments: [{ name: "captura: nada" }],
                  },
                ],
              },
            ],
          },
        ],
      },
    ];

    expect(shots(suites)).toEqual([]);
  });
});

describe("comment", () => {
  it("says when the pictures are the screens the PR touches", () => {
    const body = comment(
      [{ title: "edita", name: "1.png" }],
      "https://x",
      true,
    );

    expect(body.startsWith(MARKER)).toBe(true);
    expect(body).toContain("### 📸 Pantallas que toca este PR");
    expect(body).toContain("no cambia pruebas `@story` ni `@journey`");
  });

  it("starts with the marker and shows each picture with its caption", () => {
    const body = comment(
      [{ title: "registra [a] una persona", name: "1-test-finished-1.png" }],
      "https://example.com/pr-1",
    );

    expect(body.startsWith(MARKER)).toBe(true);
    expect(body).toContain("**registra a una persona**");
    expect(body).toContain(
      "![registra a una persona](https://example.com/pr-1/1-test-finished-1.png)",
    );
  });
});
