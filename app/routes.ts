import { type RouteConfig, index, layout, route } from "@react-router/dev/routes";

export default [
  // Root — dev landing page with health check
  index("routes/index.tsx"),

  // Login
  route("login", "routes/login/index.tsx"),
  route("login/forgot-password", "routes/login/forgot-password.tsx"),
  route("login/verify-code", "routes/login/verify-code.tsx"),
  route("login/change-password", "routes/login/change-password.tsx"),

  // Admin
  layout("routes/admin/layout.tsx", [
    route("admin/dashboard",          "routes/admin/dashboard/index.tsx"),
    route("admin/flagship/individuals", "routes/admin/flagship/individuals.tsx"),
    route("admin/youth/dashboard",    "routes/admin/youth/dashboard.tsx"),
    route("admin/flagships",          "routes/admin/flagships/index.tsx"),
    route("admin/flagships/:id",      "routes/admin/flagships/$id/index.tsx"),
    route("admin/reports",            "routes/admin/reports/index.tsx"),
    route("admin/users",              "routes/admin/users/index.tsx"),
    route("admin/users/add-user",     "routes/admin/users/add-user.tsx"),
    route("admin/individuals",                  "routes/admin/individuals/index.tsx"),
    route("admin/individuals/add-individual",   "routes/admin/individuals/add.tsx"),
    route("admin/individuals/update",           "routes/admin/individuals/update.tsx"),
    route("admin/funders",            "routes/admin/funders/index.tsx"),
    route("admin/funders/add",        "routes/admin/funders/add.tsx"),
    route("admin/funders/types",      "routes/admin/funders/types.tsx"),
    route("admin/cooperatives",       "routes/admin/cooperatives/index.tsx"),
    route("admin/cooperatives/add",   "routes/admin/cooperatives/add.tsx"),
    route("admin/commitments", "routes/admin/commitments.tsx", { id: "admin-commitments" }),
    route("admin/commitments/*", "routes/admin/commitments.tsx", { id: "admin-commitments-rest" }),
    route("admin/policy", "routes/admin/policy.tsx", { id: "admin-policy" }),
    route("admin/policy/*", "routes/admin/policy.tsx", { id: "admin-policy-rest" }),
    // Removed pages: redirect old URLs
    route("admin/value-chains/*", "routes/admin/removed-page-redirect.tsx", { id: "admin-removed-value-chains" }),
    route("admin/kpis/*", "routes/admin/removed-page-redirect.tsx", { id: "admin-removed-kpis" }),
    route("admin/agencies/*", "routes/admin/removed-page-redirect.tsx", { id: "admin-removed-agencies" }),
  ]),

  // M&E
  layout("routes/me/layout.tsx", [
    route("me/dashboard",             "routes/me/dashboard/index.tsx"),
    route("me/flagship/individuals",  "routes/me/flagship/individuals.tsx"),
    route("me/flagship/individuals/add", "routes/me/flagship/individuals/add.tsx"),
    route("me/flagship/individuals/update", "routes/me/flagship/individuals/update.tsx"),
    route("me/youth/dashboard",       "routes/me/youth/dashboard.tsx"),
    route("me/flagships",             "routes/me/flagships/index.tsx"),
    route("me/flagships/add-flagship", "routes/me/flagships/add-flagship.tsx"),
    route("me/flagships/:id",         "routes/me/flagships/$id/index.tsx"),
    route("me/cooperatives",          "routes/me/cooperatives/index.tsx"),
    route("me/cooperatives/add-cooperative", "routes/me/cooperatives/add-cooperative.tsx"),
    route("me/reports",               "routes/me/reports/index.tsx"),
    route("me/individuals",                     "routes/me/individuals/index.tsx"),
    route("me/individuals/add-individual",      "routes/me/individuals/add.tsx"),
    route("me/individuals/update",              "routes/me/individuals/update.tsx"),
    // Removed pages: redirect old URLs
    route("me/value-chains/*", "routes/me/removed-page-redirect.tsx", { id: "me-removed-value-chains" }),
    route("me/kpis/*", "routes/me/removed-page-redirect.tsx", { id: "me-removed-kpis" }),
    route("me/agencies/*", "routes/me/removed-page-redirect.tsx", { id: "me-removed-agencies" }),
    route("me/funders",            "routes/me/funders/index.tsx"),
    route("me/funders/add",        "routes/me/funders/add.tsx"),
    route("me/funders/types",      "routes/me/funders/types.tsx"),
    route("me/commitments", "routes/me/commitments.tsx", { id: "me-commitments" }),
    route("me/commitments/*", "routes/me/commitments.tsx", { id: "me-commitments-rest" }),
    route("me/policy", "routes/me/policy.tsx", { id: "me-policy" }),
    route("me/policy/*", "routes/me/policy.tsx", { id: "me-policy-rest" }),
  ]),

  // Senior Officials
  layout("routes/senior/layout.tsx", [
    route("senior/dashboard",         "routes/senior/dashboard/index.tsx"),
    route("senior/flagship/individuals", "routes/senior/flagship/individuals.tsx"),
    route("senior/youth/dashboard",   "routes/senior/youth/dashboard.tsx"),
    route("senior/flagships",         "routes/senior/flagships/index.tsx"),
    route("senior/flagships/:id",     "routes/senior/flagships/$id/index.tsx"),
    route("senior/reports",           "routes/senior/reports/index.tsx"),
    route("senior/individuals",          "routes/senior/individuals/index.tsx"),
    route("senior/cooperatives",         "routes/senior/cooperatives/index.tsx"),
    // Removed pages: redirect old URLs
    route("senior/value-chains/*", "routes/senior/removed-page-redirect.tsx", { id: "senior-removed-value-chains" }),
    route("senior/kpis/*", "routes/senior/removed-page-redirect.tsx", { id: "senior-removed-kpis" }),
    route("senior/agencies/*", "routes/senior/removed-page-redirect.tsx", { id: "senior-removed-agencies" }),
    route("senior/funders",          "routes/senior/funders/index.tsx"),
    route("senior/funders/add",      "routes/senior/funders/add.tsx"),
    route("senior/commitments", "routes/senior/commitments.tsx", { id: "senior-commitments" }),
    route("senior/commitments/*", "routes/senior/commitments.tsx", { id: "senior-commitments-rest" }),
    route("senior/policy", "routes/senior/policy.tsx", { id: "senior-policy" }),
    route("senior/policy/*", "routes/senior/policy.tsx", { id: "senior-policy-rest" }),
  ])

] satisfies RouteConfig;
