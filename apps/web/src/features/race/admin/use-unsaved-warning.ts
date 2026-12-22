import { useRouter } from "next/router";
import { useEffect, useRef } from "react";

const MESSAGE = "You have unsaved changes. Leave this page anyway?";

/** Asks before the tab closes or the route changes while `dirty`. Call `allowLeave` just before a deliberate redirect. */
export function useUnsavedWarning(dirty: boolean) {
  const router = useRouter();
  const skip = useRef(false);

  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    const path = (url: string) => url.split(/[?#]/)[0];
    const routeChange = (url: string) => {
      // Moving between the steps of one form keeps everything that was typed.
      if (skip.current || path(url) === path(router.asPath) || window.confirm(MESSAGE)) return;
      // The back button has already changed the address; put it back.
      if (window.location.pathname !== path(router.asPath)) window.history.forward();
      router.events.emit("routeChangeError");
      throw "Route change cancelled";
    };
    window.addEventListener("beforeunload", beforeUnload);
    router.events.on("routeChangeStart", routeChange);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      router.events.off("routeChangeStart", routeChange);
    };
  }, [dirty, router]);

  return {
    allowLeave: () => {
      skip.current = true;
    },
  };
}
