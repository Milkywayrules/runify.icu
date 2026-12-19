import { QueryClient } from "@tanstack/react-query";
import { RequestError } from "./api";

export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 15_000,
        retry: (count, error) =>
          count < 2 && (!(error instanceof RequestError) || error.code === "network"),
      },
    },
  });
