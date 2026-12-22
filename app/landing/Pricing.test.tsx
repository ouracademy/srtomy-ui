import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Pricing } from "./Pricing";
import { catalogFixture } from "./planCatalog.test-utils";

afterEach(cleanup);

const withFlag = (on: boolean) =>
  render(<Pricing plansAndPayments={on} catalog={catalogFixture} />);

describe("Pricing with release_plans_and_payments on", () => {
  const renderOn = () => withFlag(true);

  it("shows exactly what the API sends: a new price needs no change here", () => {
    const [, basic] = catalogFixture.plans!;
    render(
      <Pricing
        plansAndPayments
        catalog={{
          ...catalogFixture,
          plans: [
            catalogFixture.plans![0]!,
            { ...basic, monthlyPrice: 55, yearlyPrice: 550, maxPeople: 200 },
          ],
        }}
      />,
    );
    const plans = screen.getAllByRole("article");
    expect(plans).toHaveLength(2);
    expect(within(plans[1]!).getByText("S/ 55")).toBeVisible();
    expect(within(plans[1]!).getByText("S/ 550 al año")).toBeVisible();
    expect(within(plans[1]!).getByText("Hasta 200 personas")).toBeVisible();
  });

  it("shows no plan and says so when the API did not answer", () => {
    render(<Pricing plansAndPayments />);
    expect(screen.queryAllByRole("article")).toHaveLength(0);
    expect(
      screen.getByText(/No pudimos cargar los precios en este momento/),
    ).toBeVisible();
  });

  it("shows Gratis, Básico and Completo with their monthly and yearly prices", () => {
    renderOn();
    const plans = screen.getAllByRole("article");
    expect(plans).toHaveLength(3);
    const names = plans.map(
      (plan) => within(plan).getByRole("heading", { level: 3 }).textContent,
    );
    expect(names).toEqual(["Gratis", "Básico", "Completo"]);
    expect(within(plans[0]!).getByText("S/ 0")).toBeVisible();
    expect(within(plans[1]!).getByText("S/ 45")).toBeVisible();
    expect(within(plans[1]!).getByText("S/ 450 al año")).toBeVisible();
    expect(within(plans[2]!).getByText("S/ 99")).toBeVisible();
    expect(within(plans[2]!).getByText("S/ 990 al año")).toBeVisible();
  });

  it("does not offer a yearly price for the free plan", () => {
    renderOn();
    const [free] = screen.getAllByRole("article");
    expect(within(free!).queryByText(/al año/)).not.toBeInTheDocument();
  });

  it("lists what each plan includes according to the spec", () => {
    renderOn();
    const [free, basic, complete] = screen.getAllByRole("article");
    expect(within(free!).getByText("Hasta 50 personas")).toBeVisible();
    expect(within(free!).getByText("1 sede")).toBeVisible();
    expect(
      within(free!).getByText("20 mensajes al mes del asistente de IA"),
    ).toBeVisible();
    expect(within(basic!).getByText("Hasta 150 personas")).toBeVisible();
    expect(
      within(basic!).getByText("50 recordatorios por WhatsApp al mes"),
    ).toBeVisible();
    expect(
      within(basic!).getByText("Niveles de acceso propios y exportar a Excel"),
    ).toBeVisible();
    expect(within(complete!).getByText("Personas sin límite")).toBeVisible();
    expect(within(complete!).getByText("Sedes sin límite")).toBeVisible();
    expect(
      within(complete!).getByText(
        "Correos a grupos, ofrendas, turnos y voluntarios",
      ),
    ).toBeVisible();
  });

  it("offers the own WhatsApp number as an extra of the paid plans only", () => {
    renderOn();
    const [free, basic, complete] = screen.getAllByRole("article");
    const extra = "Número de WhatsApp propio: extra de S/ 49 al mes";
    expect(within(free!).queryByText(extra)).not.toBeInTheDocument();
    expect(within(basic!).getByText(extra)).toBeVisible();
    expect(within(complete!).getByText(extra)).toBeVisible();
  });

  it("tells about the 15 days of Completo for a new church", () => {
    renderOn();
    expect(
      screen.getByText(
        "Tres planes por iglesia, en soles y con IGV incluido. Toda iglesia nueva empieza con 15 días del plan Completo, y si pagas un año te ahorras 2 meses.",
      ),
    ).toBeVisible();
  });

  it("marks only Completo as recommended", () => {
    renderOn();
    const recommended = screen.getAllByText("Recomendado");
    expect(recommended).toHaveLength(1);
    expect(
      within(recommended[0]!.closest("article")!).getByRole("heading", {
        name: "Completo",
      }),
    ).toBeVisible();
  });

  it("starts the free plan in the portal and names the paid plan in WhatsApp", () => {
    renderOn();
    expect(
      screen.getByRole("link", { name: "Empezar gratis" }),
    ).toHaveAttribute("href", "/portal");
    const link = screen.getByRole("link", { name: "Elegir Básico" });
    expect(link).toHaveAttribute("target", "_blank");
    expect(decodeURIComponent(link.getAttribute("href") ?? "")).toContain(
      "Hola, quiero el plan Básico de Oveja Fiel",
    );
  });

  it("no longer names the old plans", () => {
    renderOn();
    for (const old of ["Semilla", "Crecimiento", "Red"]) {
      expect(
        screen.queryByRole("heading", { name: old }),
      ).not.toBeInTheDocument();
    }
  });
});

describe("Pricing with release_plans_and_payments off", () => {
  it("keeps showing the plans that were there before", () => {
    withFlag(false);
    const plans = screen.getAllByRole("article");
    expect(
      plans.map(
        (plan) => within(plan).getByRole("heading", { level: 3 }).textContent,
      ),
    ).toEqual(["Semilla", "Crecimiento", "Red"]);
    expect(within(plans[1]!).getByText("S/ 69")).toBeVisible();
    expect(screen.queryByText("Recomendado")).toBeVisible();
  });

  it("is off with no provider at all", () => {
    render(<Pricing />);
    expect(
      screen.getByRole("heading", { level: 3, name: "Semilla" }),
    ).toBeVisible();
  });

  it("is reachable from the page anchor", () => {
    const { container } = withFlag(false);
    expect(container.querySelector("#precios")).not.toBeNull();
  });
});
