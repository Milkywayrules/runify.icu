import type { Me, Role } from "@runify/validation";
import { useQuery } from "@tanstack/react-query";
import { api, RequestError, unwrap } from "@/lib/api";

export const meKey = ["me"] as const;

/** The signed-in account. `me` is null when signed out and undefined while loading. */
export function useMe() {
  const query = useQuery({
    queryKey: meKey,
    queryFn: async (): Promise<Me | null> => {
      try {
        return await unwrap(api.account.me.get());
      } catch (error) {
        if (error instanceof RequestError && error.code === "unauthenticated") return null;
        throw error;
      }
    },
    staleTime: 60_000,
  });
  const me = query.data;
  return { me, error: query.error, has: (role: Role) => me?.roles.includes(role) ?? false };
}
