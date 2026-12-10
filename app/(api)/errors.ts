// The only place outside client.ts that touches axios: components import the error guard and
// the request-config type from here, so the architecture rule (axios-only-in-api-layer) holds
// and the types, with their autocomplete, stay those of axios.
export { isAxiosError as isApiError } from "axios";
export type { AxiosRequestConfig as ApiRequestConfig } from "axios";
