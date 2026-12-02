// 0 is an event and 1 a course, as the form stores it.
export const EVENT_KINDS = [
  { id: 0, label: "Evento", title: "Nuevo evento" },
  { id: 1, label: "Curso", title: "Nuevo curso" },
] as const;

export const kindLabel = (type: number) =>
  EVENT_KINDS.find((kind) => kind.id === type)?.label ?? "Evento";

export const kindTitle = (type: number) =>
  EVENT_KINDS.find((kind) => kind.id === type)?.title ?? "Nuevo evento";
