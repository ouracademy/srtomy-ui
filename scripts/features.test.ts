import { describe, expect, it } from "vitest";

import { catalog, render, type ListedSuite } from "./features.mjs";

const issue = (n: number) => [
  { annotations: [{ type: "issue", description: `#${n}` }] },
];

const story = (title: string, n?: number) => ({
  file: "registration.spec.ts",
  title: `${title} @story`,
  tags: ["story"],
  tests: n ? issue(n) : [],
});

const file = (...suites: ListedSuite[]): ListedSuite => ({
  title: "registration.spec.ts",
  suites,
});

describe("catalog", () => {
  it("groups the stories by module and feature, with the issue of each feature", () => {
    const { features } = catalog([
      file(
        {
          title: "Eventos › Inscripción",
          specs: [story("al agotarse los lugares no deja inscribirse", 165)],
        },
        {
          title: "Accesos › Invitaciones",
          specs: [story("invita por correo con un cargo", 161)],
        },
      ),
    ]);

    expect(features).toEqual([
      {
        module: "Accesos",
        feature: "Invitaciones",
        issues: ["#161"],
        scenarios: ["invita por correo con un cargo"],
      },
      {
        module: "Eventos",
        feature: "Inscripción",
        issues: ["#165"],
        scenarios: ["al agotarse los lugares no deja inscribirse"],
      },
    ]);
  });

  it("joins a feature split across files and lists each scenario once though every browser runs it", () => {
    const scenario = story("crea un evento", 182);
    const { features } = catalog([
      file({ title: "Eventos › Creación", specs: [scenario, scenario] }),
      file({
        title: "Eventos › Creación",
        specs: [story("crea un curso", 182)],
      }),
    ]);

    expect(features).toEqual([
      {
        module: "Eventos",
        feature: "Creación",
        issues: ["#182"],
        scenarios: ["crea un evento", "crea un curso"],
      },
    ]);
  });

  it("keeps journeys apart, leaves out smoke tests and puts a story with no module at the end", () => {
    const { features, journeys } = catalog([
      file({
        title: "Iglesia › Alta de iglesia",
        specs: [
          {
            file: "onboarding.spec.ts",
            title: "un usuario sin iglesias crea la suya @journey",
            tags: ["journey"],
          },
          {
            file: "onboarding.spec.ts",
            title: "la app arranca",
            tags: ["smoke"],
          },
        ],
      }),
      file({ title: "Visibilidad", specs: [story("elige quién ve la lista")] }),
    ]);

    expect(journeys).toEqual([
      {
        title: "un usuario sin iglesias crea la suya",
        file: "tests/onboarding.spec.ts",
      },
    ]);
    expect(features).toEqual([
      {
        module: "Sin módulo",
        feature: "Visibilidad",
        issues: [],
        scenarios: ["elige quién ve la lista"],
      },
    ]);
  });
});

describe("render", () => {
  const sample = {
    features: [
      {
        module: "Eventos",
        feature: "Inscripción",
        issues: ["#165"],
        scenarios: [
          "al agotarse los lugares no deja inscribirse",
          "se cancela con el enlace",
        ],
      },
      {
        module: "Eventos",
        feature: "Edición",
        issues: [],
        scenarios: ["guarda con Guardar"],
      },
      {
        module: "Personas",
        feature: "Registro",
        issues: ["#178"],
        scenarios: ["registra a una persona"],
      },
    ],
    journeys: [
      {
        title: "la iglesia crea un evento",
        file: "tests/registration.spec.ts",
      },
    ],
  };

  it("prints a tree for the terminal", () => {
    expect(render(sample, false)).toBe(
      [
        "Eventos",
        "  Inscripción (#165)",
        "    - al agotarse los lugares no deja inscribirse",
        "    - se cancela con el enlace",
        "  Edición (sin issue)",
        "    - guarda con Guardar",
        "",
        "Personas",
        "  Registro (#178)",
        "    - registra a una persona",
        "",
        "Recorridos (@journey)",
        "  - la iglesia crea un evento (tests/registration.spec.ts)",
        "",
      ].join("\n"),
    );
  });

  it("prints the same tree in Markdown", () => {
    expect(render(sample, true)).toBe(
      [
        "## Eventos",
        "",
        "### Inscripción (#165)",
        "",
        "- al agotarse los lugares no deja inscribirse",
        "- se cancela con el enlace",
        "",
        "### Edición (sin issue)",
        "",
        "- guarda con Guardar",
        "",
        "## Personas",
        "",
        "### Registro (#178)",
        "",
        "- registra a una persona",
        "",
        "## Recorridos (`@journey`)",
        "",
        "- la iglesia crea un evento (`tests/registration.spec.ts`)",
        "",
      ].join("\n"),
    );
  });
});
