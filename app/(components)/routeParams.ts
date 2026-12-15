/**
 * The props Next gives the page or layout of a dynamic route, named by the
 * segments of its folder (`[nodeId]`, `[id]`, `[slug]`, ...). Next always
 * passes a param as text, so each one is a `string` (docs/code-style.md).
 */
export type RouteProps<Name extends string> = Readonly<{
  params: Promise<{ [Key in Name]: string }>;
}>;
