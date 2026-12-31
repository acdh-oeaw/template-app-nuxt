---
name: template-features
description: Add or remove documented optional features in an existing ACDH Nuxt app. Use for a contact form, CMS-backed pages, OpenAPI, Vue Query, Typesense, or locale-prefixed routing.
---

# Change an optional feature in an ACDH Nuxt app

Start at the app repository root. Use the recipe for the requested change and inspect the
app's current implementation before editing. Projects can combine features and can add
them after initial setup.

- The template has a CMS, a contact form, search with Typesense, Vue Query and others, which `pnpm run feature list` prints.
  See [add and remove](../../../docs/integrations.md#add-and-remove):
  1. Check that `commit` in `config/template.json` is set. If it is `null`, find it with steps 2 and 3 of the
     [`update-template` skill](../update-template/SKILL.md), set it, and commit that. If the list lacks a feature, the
     template added it later, so update the app first.
  2. Commit or stash changes, and run `pnpm run feature add <name>` or `pnpm run feature remove <name>`. Resolve
     conflicts by keeping the changes of the app, add the files with `git add`, and run it again with `--continue`.
  3. After adding, read the diff, and adapt the new code to what the app changed or removed. Do the steps which the
     command printed, add new variables from `.env.local.example` to `.env.local`, and translate new messages for
     locales which the template does not have.
  4. After removing, delete what the app added for the feature, except for content, which needs a confirmation. Search for
     remaining mentions, and add dependencies again which the app uses itself.
- To remove analytics, the imprint or tracing, which are built in, follow the "Remove" section of their page in `docs/`.
- For editorial pages from an external CMS, or an OpenAPI client, use the page linked in the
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
