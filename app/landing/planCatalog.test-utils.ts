import type { PlansResponse } from "@/app/(api)/generated/aPIOvejafiel.schemas";

/** A catalog as srtomy-api answers `GET /public/plans`, for the landing tests. */
export const catalogFixture: PlansResponse = {
  trialDays: 15,
  trialPlan: "COMPLETE",
  plans: [
    {
      plan: "FREE",
      name: "Gratis",
      tagline: "Para iglesias que recién empiezan.",
      currency: "PEN",
      monthlyPrice: 0,
      maxPeople: 50,
      maxLocations: 1,
      aiMessages: 20,
      highlighted: false,
      features: [
        "Eventos y cursos con asistencia desde el celular",
        "Enlace público para compartir tus eventos",
      ],
    },
    {
      plan: "BASIC",
      name: "Básico",
      tagline: "Para iglesias con un equipo que ya se organiza.",
      currency: "PEN",
      monthlyPrice: 45,
      yearlyPrice: 450,
      maxPeople: 150,
      maxLocations: 1,
      aiMessages: 150,
      whatsappReminders: 50,
      ownNumberMonthlyPrice: 49,
      highlighted: false,
      features: ["Niveles de acceso propios y exportar a Excel"],
    },
    {
      plan: "COMPLETE",
      name: "Completo",
      tagline: "Para iglesias con varias sedes y mucha gente.",
      currency: "PEN",
      monthlyPrice: 99,
      yearlyPrice: 990,
      aiMessages: 800,
      whatsappReminders: 400,
      ownNumberMonthlyPrice: 49,
      highlighted: true,
      features: ["Correos a grupos, ofrendas, turnos y voluntarios"],
    },
  ],
};
