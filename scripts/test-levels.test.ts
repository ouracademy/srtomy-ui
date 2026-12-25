import { describe, expect, it } from "vitest";

import {
  missingCompanions,
  specsFolder,
  unnamedStories,
  untagged,
} from "./test-levels.mjs";

const spec = (title: string, tags: string[]) => ({
  file: "groups.spec.ts",
  title,
  tags,
});

describe("untagged", () => {
  it("accepts tests with exactly one level, nested at any depth", () => {
    expect(
      untagged([
        {
          specs: [spec("a", ["smoke"])],
          suites: [{ specs: [spec("b", ["story", "a11y"])] }],
        },
        { suites: [{ suites: [{ specs: [spec("c", ["journey"])] }] }] },
      ]),
    ).toEqual([]);
  });

  it("names a test with no level", () => {
    expect(untagged([{ specs: [spec("crea un grupo", [])] }])).toEqual([
      "tests/groups.spec.ts: «crea un grupo» tiene ninguno",
    ]);
  });

  it("refuses a test with two levels, once even if every browser lists it", () => {
    const twice = spec("crea un grupo", ["story", "journey"]);

    expect(untagged([{ specs: [twice, twice] }])).toEqual([
      "tests/groups.spec.ts: «crea un grupo» tiene @story, @journey",
    ]);
  });
});

describe("unnamedStories", () => {
  const story = (issue?: string) => ({
    file: "registration.spec.ts",
    title: "al agotarse los lugares no deja inscribirse",
    tags: ["story"],
    tests: [
      {
        annotations: issue ? [{ type: "issue", description: issue }] : [],
      },
    ],
  });
  const inFile = (...suites: object[]) => [
    { title: "registration.spec.ts", suites },
  ];
  const where =
    "tests/registration.spec.ts: «al agotarse los lugares no deja inscribirse»";

  it("accepts a story in a describe «Módulo › Funcionalidad» of a listed module, with its issue", () => {
    expect(
      unnamedStories(
        inFile({
          title: "Eventos › Inscripción",
          suites: [{ title: "con cupo", specs: [story("#165")] }],
        }),
      ),
    ).toEqual([]);
  });

  it("asks nothing of smoke tests or journeys", () => {
    expect(
      unnamedStories(
        inFile({
          title: "Sesión",
          specs: [
            { file: "auth.spec.ts", title: "redirige", tags: ["smoke"] },
            { file: "auth.spec.ts", title: "recorre", tags: ["journey"] },
          ],
        }),
      ),
    ).toEqual([]);
  });

  it("refuses a story whose describe is not «Módulo › Funcionalidad»", () => {
    expect(
      unnamedStories(inFile({ title: "Inscripción", specs: [story("#165")] })),
    ).toEqual([`${where} no está en un describe «Módulo › Funcionalidad»`]);
  });

  it("refuses a module that is not in the list, so the same one is not named twice", () => {
    expect(
      unnamedStories(
        inFile({ title: "Calendario › Inscripción", specs: [story("#165")] }),
      ),
    ).toEqual([
      `${where} es del módulo «Calendario», que no está en la lista (Iglesia, Personas, Accesos, Eventos, Mi espacio, WhatsApp, Notificaciones, Asistente, Portal)`,
    ]);
  });

  it("refuses a story with no issue, or one not written #N", () => {
    expect(
      unnamedStories(
        inFile(
          { title: "Eventos › Inscripción", specs: [story()] },
          { title: "Eventos › Compartir", specs: [story("specs/007")] },
        ),
      ),
    ).toEqual([
      `${where} no tiene la anotación issue`,
      `${where} cita el issue «specs/007», que no es #N`,
    ]);
  });
});

describe("missingCompanions", () => {
  const files: Record<string, string> = {
    "app/(components)/SaveButton.test.tsx":
      'import { SaveButton } from "./SaveButton";',
    "app/portal/x.test.ts": 'import { f } from "@/app/(api)/services/people";',
  };
  const read = (path: string) => files[path] ?? "";

  it("accepts code changed with a test of the same name or one that imports it", () => {
    expect(
      missingCompanions(
        [
          "app/(components)/SaveButton.tsx",
          "app/(api)/services/people.ts",
          "app/(components)/SaveButton.test.tsx",
          "app/portal/x.test.ts",
        ],
        read,
      ),
    ).toEqual([]);
  });

  it("names the code that changed with no test", () => {
    expect(
      missingCompanions(
        ["app/(components)/Loading.tsx", "app/portal/x.test.ts"],
        read,
      ),
    ).toEqual(["app/(components)/Loading.tsx"]);
  });

  it("asks nothing of router screens, generated code, types or files that are not code", () => {
    expect(
      missingCompanions(
        [
          "app/portal/[nodeId]/page.tsx",
          "app/layout.tsx",
          "app/(api)/generated/people.ts",
          "types/x.d.ts",
          "README.md",
        ],
        read,
      ),
    ).toEqual([]);
  });
});

describe("specsFolder", () => {
  it("accepts a repo without a specs/ folder", () => {
    expect(specsFolder(() => false)).toEqual([]);
  });

  it("refuses a specs/ folder and says where its content goes", () => {
    const report = specsFolder((path) => path === "specs").join("\n");

    expect(report).toContain("Existe la carpeta specs/");
    expect(report).toContain("issue de GitHub");
  });
});
