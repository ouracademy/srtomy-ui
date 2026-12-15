import { describe, expect, it } from "vitest";

import { comment, MARKER, pick, shots, type Spec } from "./evidence.mjs";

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
