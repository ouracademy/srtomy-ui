// The portal only leaves to an https page, or to itself (the gateway of tests
// comes back to it).
export const isSafeCheckoutUrl = (url: string, ownOrigin: string) => {
  try {
    const { protocol, origin } = new URL(url);
    return protocol === "https:" || origin === ownOrigin;
  } catch {
    return false;
  }
};
