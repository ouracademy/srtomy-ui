import { afterEach, describe, expect, it } from "vitest";
import {
  heldPaymentReturn,
  holdPaymentReturn,
  paymentReturnOf,
  releasePaymentReturn,
} from "./paymentReturn";

afterEach(releasePaymentReturn);

const back = "/portal/c1/billing?pago=completado";

describe("the result of a payment, across a sign-in", () => {
  it("holds its address until it is released", () => {
    holdPaymentReturn(back);
    expect(heldPaymentReturn()).toBe(back);

    releasePaymentReturn();
    expect(heldPaymentReturn()).toBeUndefined();
  });

  it.each([
    "/portal",
    "/portal/c1/billing",
    "/portal/c1/person?pago=completado",
    "/invitacion/abc",
  ])("holds nothing for %s", (path) => {
    expect(paymentReturnOf(path)).toBeUndefined();
  });
});
