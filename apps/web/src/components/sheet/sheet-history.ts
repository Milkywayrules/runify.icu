import Router from "next/router";

/**
 * Lets the browser's back button close a sheet. Each open sheet owns one history entry on top of
 * the page it opened on; leaving that entry closes it. Next.js never hears about these steps, so the
 * page does not load or scroll.
 */
interface SheetState {
  sheets?: string[];
}
const open = new Map<string, () => void>();
/** Going back takes a moment. The next sheet waits for it, or it would be the one to close. */
let leaving: Promise<void> | null = null;
let left: (() => void) | null = null;

const sheetsIn = (state: unknown) => (state as SheetState | null)?.sheets ?? [];

function onPopState(event: PopStateEvent) {
  const kept = sheetsIn(event.state);
  const closed = [...open].filter(([id]) => !kept.includes(id));
  if (closed.length === 0 && !left) return;
  // Still on the page that Next.js shows: nothing for it to do.
  const here = window.location.pathname + window.location.search + window.location.hash;
  if (left || here === Router.asPath) event.stopImmediatePropagation();
  left?.();
  for (const [id, close] of closed) {
    open.delete(id);
    close();
  }
}

function leave() {
  const { href } = window.location;
  const state = { ...window.history.state, sheets: sheetsIn(window.history.state).slice(0, -1) };
  leaving = new Promise((resolve) => {
    left = () => {
      left = null;
      leaving = null;
      // The page may have changed its address while the sheet was open, for example with filters.
      if (window.location.href !== href) window.history.replaceState(state, "", href);
      resolve();
    };
  });
  window.history.back();
}

/** Returns what to call when the sheet closes in any other way. */
export function enterSheet(id: string, close: () => void) {
  let cancelled = false;
  window.addEventListener("popstate", onPopState, { capture: true });
  const enter = () => {
    if (cancelled) return;
    const { state } = window.history;
    window.history.pushState({ ...state, sheets: [...sheetsIn(state), id] }, "");
    open.set(id, close);
  };
  if (leaving) leaving.then(enter);
  else enter();
  return () => {
    cancelled = true;
    // Already gone with the back button, or another page is on top by now.
    if (open.delete(id) && sheetsIn(window.history.state).at(-1) === id) leave();
  };
}
