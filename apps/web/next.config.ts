import { join } from "node:path";
import type { NextConfig } from "next";

const config: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: join(import.meta.dirname, "../.."),
  transpilePackages: ["@runify/validation"],
  // One copy of Mantine on the server: externals would mix its CJS and ESM builds and split its context.
  bundlePagesRouterDependencies: true,
  experimental: {
    optimizePackageImports: ["@mantine/core", "@mantine/hooks", "@tabler/icons-react"],
    agentUpgrade: false,
    // Just above MAX_FILE_BYTES; the proxy cuts off anything longer, so the server could not explain it.
    proxyClientMaxBodySize: "16mb",
  },
  // The root AGENTS.md is the only agent instruction file here.
  agentRules: false,
  poweredByHeader: false,
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        // `next dev` serves one of its own scripts as JSON, which nosniff would block.
        ...(process.env.NODE_ENV === "production"
          ? [{ key: "X-Content-Type-Options", value: "nosniff" }]
          : []),
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    },
  ],
};
export default config;
