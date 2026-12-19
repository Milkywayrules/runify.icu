/** Today's date in Jakarta, the clock every countdown and rule of runify follows. */
export const jakartaToday = (): string =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
