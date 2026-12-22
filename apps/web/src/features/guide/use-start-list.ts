import { useLocalStorage } from "@mantine/hooks";

/** Remembered on this device, like the layout choices. */
export function useStartList() {
  const [state, setState] = useLocalStorage<"shown" | "hidden">({
    key: "runify-start-list",
    defaultValue: "shown",
    // Only used on parts that wait for the runner's own data, so there is nothing to hydrate.
    getInitialValueInEffect: false,
  });
  return {
    hidden: state === "hidden",
    hide: () => setState("hidden"),
    show: () => setState("shown"),
  };
}
