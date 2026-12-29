// The rejections nobody handled while `run` was going: what a screen that does
// not catch an error leaves behind, instead of failing the whole test run.
export const unhandledRejectionsOf = async (run: () => Promise<void>) => {
  const reasons: unknown[] = [];
  const listeners = process.listeners("unhandledRejection");
  process.removeAllListeners("unhandledRejection");
  process.on("unhandledRejection", (reason) => reasons.push(reason));
  try {
    await run();
    await new Promise((resolve) => setTimeout(resolve, 0));
  } finally {
    process.removeAllListeners("unhandledRejection");
    for (const listener of listeners)
      process.on("unhandledRejection", listener);
  }
  return reasons;
};
