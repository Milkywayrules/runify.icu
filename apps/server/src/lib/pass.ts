import type { Deps } from "./deps";

const INTERVAL_MS = 10 * 60_000;

/** Runs a timed pass now and again after each interval (AD-14). stop() waits for the pass in flight. */
export function startPass(
  { logger }: Pick<Deps, "logger">,
  name: string,
  pass: () => Promise<number>,
  { intervalMs = INTERVAL_MS } = {},
) {
  let running: Promise<unknown> = Promise.resolve();
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const tick = () => {
    if (stopped) return;
    running = pass()
      .then((count) => count > 0 && logger.info({ pass: name, count }, "pass done"))
      .catch((err) => logger.error({ err, pass: name }, "pass failed"))
      .finally(() => {
        if (!stopped) timer = setTimeout(tick, intervalMs);
      });
  };
  tick();

  return async function stop() {
    stopped = true;
    clearTimeout(timer);
    await running;
  };
}
