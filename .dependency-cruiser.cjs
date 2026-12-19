// Namespace boundaries from architecture-runify-icu/namespaces.md (AD-2, AD-3, AD-9, AD-10).
const SERVER = "^apps/server/src/modules";
const WEB = "^apps/web/src/features";
const entry = "(index|api|public)\\.tsx?$";

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "no-circular",
      severity: "error",
      from: {},
      to: { circular: true, viaOnly: { dependencyTypesNot: ["type-only"] } },
    },
    {
      name: "server-account-is-a-leaf",
      severity: "error",
      from: { path: `${SERVER}/account/` },
      to: { path: `${SERVER}/(race|ops)/` },
    },
    {
      name: "server-race-not-ops",
      severity: "error",
      from: { path: `${SERVER}/race/` },
      to: { path: `${SERVER}/ops/` },
    },
    {
      name: "server-ops-not-race",
      severity: "error",
      from: { path: `${SERVER}/ops/` },
      to: { path: `${SERVER}/race/` },
    },
    {
      name: "server-history-is-a-leaf",
      comment: "AD-13: everyone may record history, history knows nobody",
      severity: "error",
      from: { path: `${SERVER}/history/` },
      to: { path: `${SERVER}/(race|account|ops)/` },
    },
    {
      name: "server-history-entry-only",
      severity: "error",
      from: { path: "^apps/server/src/", pathNot: `${SERVER}/history/` },
      to: { path: `${SERVER}/history/`, pathNot: `${SERVER}/history/index\\.ts$` },
    },
    {
      name: "audit-table-belongs-to-history",
      severity: "error",
      from: { path: "^(apps|packages)/", pathNot: [`${SERVER}/history/`, "\\.test\\.ts$"] },
      to: { path: "^packages/db/src/history\\.ts$" },
    },
    {
      name: "server-submodule-public-entry-only",
      comment: "race/catalog may reach race/schedule only through index.ts, api.ts or public.ts",
      severity: "error",
      from: { path: `${SERVER}/([^/]+)/([^/]+)/` },
      to: {
        path: `${SERVER}/([^/]+)/([^/]+)/`,
        pathNot: [`${SERVER}/$1/$2/`, `${SERVER}/[^/]+/[^/]+/${entry}`],
      },
    },
    {
      name: "web-feature-public-entry-only",
      severity: "error",
      from: { path: `${WEB}/(race/[^/]+|[^/]+)/` },
      to: {
        path: `${WEB}/`,
        pathNot: [`${WEB}/$1/`, `${WEB}/(race/[^/]+|[^/]+)/${entry}`],
      },
    },
    {
      name: "web-uses-service-types-only",
      comment: "the browser talks to services through Eden; only their App type may cross",
      severity: "error",
      from: { path: "^apps/web/" },
      to: { path: "^apps/(server|notifications)/", dependencyTypesNot: ["type-only"] },
    },
    {
      name: "web-no-database",
      severity: "error",
      from: { path: "^apps/web/" },
      to: { path: "^packages/(db|mailer)/", dependencyTypesNot: ["type-only"] },
    },
    {
      name: "services-are-separate",
      severity: "error",
      from: { path: "^apps/(server|notifications)/" },
      to: { path: "^apps/", pathNot: "^apps/$1/" },
    },
    {
      name: "notifications-not-domain-db",
      severity: "error",
      from: { path: "^apps/notifications/src/", pathNot: "\\.test\\.ts$" },
      to: { path: "^packages/(db|mailer)/" },
    },
    {
      name: "packages-not-apps",
      severity: "error",
      from: { path: "^packages/" },
      to: { path: "^apps/" },
    },
    {
      name: "no-unresolvable",
      severity: "error",
      from: {},
      to: { couldNotResolve: true, pathNot: "^bun(:|$)" },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    exclude: { path: "(\\.next|/drizzle/)" },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default", "types"],
    },
  },
};
