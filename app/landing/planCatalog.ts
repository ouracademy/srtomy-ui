import type {
  CatalogPlanResponse,
  PlansResponse,
} from "@/app/(api)/generated/aPIOvejafiel.schemas";
import { remindersPerMonth } from "@/app/(components)/remindersPerMonth";
import { planInterest, type Plan } from "./content";

// The landing's plans come from srtomy-api (`GET /public/plans`, its plan
// templates): every name, price, limit and extra is what the API answered, so
// a price changes in one place (srtomy-api ADR 0013). This file only writes
// them as the lines of a card.

export const formatPrice = (amount: number, currency = "PEN") => {
  const value = Number.isInteger(amount)
    ? String(amount)
    : amount.toFixed(2).replace(".", ",");
  return `${currency === "PEN" ? "S/" : currency} ${value}`;
};

const people = (max: number | undefined) =>
  max == null ? "Personas sin límite" : `Hasta ${max} personas`;

const locations = (max: number | undefined) => {
  if (max == null) return "Sedes sin límite";
  return max === 1 ? "1 sede" : `Hasta ${max} sedes`;
};

const card = (
  plan: CatalogPlanResponse,
  previous: CatalogPlanResponse | undefined,
): Plan => {
  const name = plan.name ?? "";
  const currency = plan.currency ?? "PEN";
  const price = plan.monthlyPrice ?? 0;
  const lines = [
    previous ? `Todo lo de ${previous.name}` : undefined,
    people(plan.maxPeople ?? undefined),
    locations(plan.maxLocations ?? undefined),
    `${plan.aiMessages ?? 0} mensajes al mes del asistente de IA`,
    plan.whatsappReminders == null
      ? undefined
      : remindersPerMonth(plan.whatsappReminders),
    ...(plan.features ?? []),
    plan.ownNumberMonthlyPrice == null
      ? undefined
      : `Número de WhatsApp propio: extra de ${formatPrice(plan.ownNumberMonthlyPrice, currency)} al mes`,
  ];
  return {
    name,
    tagline: plan.tagline ?? "",
    price,
    currency,
    yearlyPrice: plan.yearlyPrice ?? undefined,
    features: lines.filter((line): line is string => line !== undefined),
    cta: price === 0 ? "Empezar gratis" : `Elegir ${name}`,
    href: price === 0 ? "/portal" : planInterest(name),
    highlighted: plan.highlighted ?? false,
  };
};

/** The cards of the landing, in the order the API gives (the cheapest first). */
export const plansFromCatalog = (catalog: PlansResponse): Plan[] => {
  const plans = catalog.plans ?? [];
  return plans.map((plan, index) => card(plan, plans[index - 1]));
};

/**
 * The sentence under the title: the currency, the trial and what paying a year
 * saves, all from the catalog. Months saved come from the first paid plan.
 */
export const pricingIntro = (catalog: PlansResponse): string => {
  const plans = catalog.plans ?? [];
  const currency = plans[0]?.currency ?? "PEN";
  const money =
    currency === "PEN" ? "en soles y con IGV incluido" : `en ${currency}`;
  const trial = plans.find((plan) => plan.plan === catalog.trialPlan);
  const paid = plans.find(
    (plan) => (plan.monthlyPrice ?? 0) > 0 && plan.yearlyPrice != null,
  );
  const saved = paid
    ? Math.round(12 - (paid.yearlyPrice ?? 0) / (paid.monthlyPrice ?? 1))
    : 0;
  const count =
    ["Ningún", "Un", "Dos", "Tres", "Cuatro", "Cinco"][plans.length] ??
    String(plans.length);
  const sentences = [
    `${count} ${plans.length === 1 ? "plan" : "planes"} por iglesia, ${money}.`,
  ];
  const months = saved === 1 ? "mes" : "meses";
  const saving = `te ahorras ${saved} ${months}`;
  if (trial && catalog.trialDays) {
    const start = `Toda iglesia nueva empieza con ${catalog.trialDays} días del plan ${trial.name}`;
    sentences.push(
      saved > 0 ? `${start}, y si pagas un año ${saving}.` : `${start}.`,
    );
  } else if (saved > 0) {
    sentences.push(`Si pagas un año ${saving}.`);
  }
  return sentences.join(" ");
};
