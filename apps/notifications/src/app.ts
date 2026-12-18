import { Elysia } from "elysia";

export const createApp = () => new Elysia({ prefix: "/notify" }).group("/api", (api) => api);
export type App = ReturnType<typeof createApp>;
