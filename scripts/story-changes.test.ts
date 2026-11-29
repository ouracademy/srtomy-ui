import { describe, expect, it } from "vitest";

import { agentWarning, prComment, storyChanges } from "./story-changes.mjs";

const file = (path: string, content: string, deleted = false) => ({
  path,
  content,
  deleted,
});

const story = `const story = {
  tag: "@story",
  annotation: { type: "issue", description: "#164" },
};`;

describe("storyChanges", () => {
  it("finds the changed stories and journeys with the issues they cite", () => {
    const changes = storyChanges([
      file("tests/event-recurrence.spec.ts", story),
      file(
        "tests/invitations.spec.ts",
        'test("acepta @journey", …); test("invita @story", …)',
      ),
    ]);

    expect(changes).toEqual([
      {
        path: "tests/event-recurrence.spec.ts",
        levels: ["@story"],
        issues: ["#164"],
        deleted: false,
      },
      {
        path: "tests/invitations.spec.ts",
        levels: ["@journey", "@story"],
        issues: [],
        deleted: false,
      },
    ]);
  });

  it("leaves out smoke tests, unit tests and anything outside tests/", () => {
    expect(
      storyChanges([
        file("tests/smoke.spec.ts", '{ tag: "@smoke" }'),
        file("app/Foo.test.tsx", '"@story"'),
        file("docs/x.md", "@story"),
      ]),
    ).toEqual([]);
  });

  it("keeps a deleted story, read as it was", () => {
    expect(storyChanges([file("tests/old.spec.ts", story, true)])).toEqual([
      {
        path: "tests/old.spec.ts",
        levels: ["@story"],
        issues: ["#164"],
        deleted: true,
      },
    ]);
  });
});

describe("the messages", () => {
  const changes = storyChanges([
    file("tests/event-recurrence.spec.ts", story),
    file("tests/old.spec.ts", '"@journey"', true),
  ]);

  it("the PR comment lists each file with its level and issue", () => {
    const comment = prComment(changes);

    expect(comment).toContain(
      "- `tests/event-recurrence.spec.ts` (@story, issue #164)",
    );
    expect(comment).toContain("- `tests/old.spec.ts` (@journey, borrada)");
  });

  it("the agent is asked to tell the person", () => {
    expect(agentWarning(changes)).toContain("díselo a la persona");
  });
});
