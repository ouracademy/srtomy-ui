import { AxiosError, AxiosHeaders } from "axios";

// What a request fails with when the plan does not allow it.
export const planError = (detail: string) =>
  new AxiosError("fail", "ERR_BAD_REQUEST", undefined, undefined, {
    status: 402,
    statusText: "Payment Required",
    headers: {},
    config: { headers: new AxiosHeaders() },
    data: { detail, code: "limit.people" },
  });
