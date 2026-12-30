// The WhatsApp reminders a plan includes, as the landing and «Plan y pagos»
// write them.
export const remindersPerMonth = (count: number) =>
  `${count} ${count === 1 ? "recordatorio" : "recordatorios"} por WhatsApp al mes`;
