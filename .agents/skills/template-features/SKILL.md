---
name: template-features
description: Add or remove documented optional features in an existing ACDH Nuxt app. Use for a contact form, CMS-backed pages, OpenAPI, Vue Query, Typesense, or locale-prefixed routing.
---

# Change an optional feature in an ACDH Nuxt app

Start at the app repository root. Use the recipe for the requested change and inspect the
app's current implementation before editing. Projects can combine features and can add
them after initial setup.

- A contact form (`contact-form`), search with Typesense (`search`) and Vue Query (`vue-query`) are tested patches. Commit or stash changes, run
  `pnpm run feature apply <name>`, and do the steps it prints. Resolve conflicts by keeping the changes of the app, then run it again with
  `--continue`. If `features/<name>/` is missing, copy the folder from `main` of the
  `repository` in `config/template.json`, and commit it first. To remove it, follow the page of the feature in `docs/`.
- To remove analytics, the imprint or tracing, which are built in, follow the "Remove" section of their page in `docs/`.
- For editorial pages, or an OpenAPI client, use the page linked in the
  [recipes](../../../docs/integrations.md#recipes).
- To remove locale prefixes for a single-language app, follow the
  [single-locale checklist](../../../docs/i18n.md#single-locale-apps). Keep the
  translation system. To restore prefixes, register the requested locales and catalogs,
  restore the routing strategy and switcher as needed, and update links, canonical metadata,
  sitemap paths, and E2E expectations. Preserve existing public URLs with redirects when
  migrating an already deployed app.

When adding a feature, reuse the app's existing dependencies, API handlers, configuration,
and local Compose services where they serve the same purpose. Apply the recipe to the first
real project page, endpoint, or dataset. For a local Typesense service, use the app's repository
slug as the Compose project name and check for host-port conflicts.

When a feature uses a secret, add the names of the fields and headers which contain it to
`redactedNames` in `server/utils/sanitize.ts`, so that they are redacted in logs.

When removing a feature, start with the recipe's removal notes. Find its routes, imports,
dependencies, and tests. Remove only what belongs exclusively to that feature. Also inspect
navigation, translations, environment examples, CI and deployment settings, Compose services,
and documentation, since type checking cannot find all of those references. Report any
external credentials, services, or stored data that still need cleanup without changing or
deleting them unless the user requested it.

Run `pnpm run types:check`, `pnpm run lint:check`, and the relevant build and tests from the
[testing guide](../../../docs/testing.md). Follow the recipe's verification
steps for the integration itself. Check a representative flow through any existing feature that
shares the changed code or service. Summarize what changed, which checks ran, and any deployment
or service configuration still needed.
