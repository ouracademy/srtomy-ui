import { z } from "zod";
import { eventRange } from "@/app/(components)/eventRange";
import { recurrenceSchema } from "@/app/(components)/recurrence";
import {
  registrationErrors,
  type RegistrationFormData,
} from "@/app/(components)/registration";

// The values of EventForm. They live apart from the form so that its fields
// (EndDateField, RecurrenceFields, RegistrationModeField) can type their form
// without importing EventForm, which imports them.
const fields = z.object({
  name: z.string().trim().min(1, { message: "Por favor ingrese el título" }),
  date: z.date({ error: "Escribe una fecha válida" }),
  // The day the event ends: the same as `date` unless it lasts several days.
  endDate: z.date({ error: "Escribe una fecha válida" }),
  startTime: z.date({ error: "Escribe una hora válida" }),
  endTime: z.date({ error: "Escribe una hora válida" }),
  address: z.string().optional(),
  description: z.string().optional(),
  recurrence: recurrenceSchema,
  type: z.number(),
  speakers: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
    }),
  ),
  // How the event takes sign-ups. Only new events that do not repeat set it
  // here; for an existing event it is set from the event itself.
  // How a sub-event is entered; only a sub-event has it.
  registrationMode: z.enum(["INHERIT", "OWN", "OPEN"]).optional(),
  // A sub-event with its own sign-up asks for a place in its event first.
  requiresContainerRegistration: z.boolean().optional(),
  registration: z
    .custom<RegistrationFormData>()
    .superRefine((value, context) => {
      for (const message of registrationErrors(value)) {
        context.addIssue({ code: "custom", message });
      }
    }),
});

export const eventFormSchema = fields.superRefine((values, context) => {
  const { start, end } = eventRange(values);
  if (end <= start) {
    context.addIssue({
      code: "custom",
      path: ["endTime"],
      message: "El evento debe terminar después de empezar",
    });
  }
});

export type EventDetailFormData = z.infer<typeof eventFormSchema>;
