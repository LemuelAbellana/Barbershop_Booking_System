const TICK_MS = 60_000;

// On globalThis, so a dev reload replaces the timer instead of adding a second one.
const store = globalThis as typeof globalThis & {
  shopTimer?: NodeJS.Timeout;
  isShopTicking?: boolean;
};

/** Runs the shop's automations every minute, for as long as this server is up. */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    if (
      !process.env.DATABASE_URL ||
      process.env.NEXT_PHASE === "phase-production-build"
    )
      return;
    const [{ runAutomations }, { serverCtx }, { logError }] = await Promise.all(
      [
        import("@/lib/server/automations"),
        import("@/lib/server/data"),
        import("@/lib/server/log"),
      ],
    );
    const tick = async () => {
      if (store.isShopTicking) return;
      store.isShopTicking = true;
      try {
        await runAutomations(serverCtx());
      } catch (error) {
        logError("Automations", error);
      } finally {
        store.isShopTicking = false;
      }
    };
    clearInterval(store.shopTimer);
    store.shopTimer = setInterval(() => void tick(), TICK_MS);
    store.shopTimer.unref();
  }
}
