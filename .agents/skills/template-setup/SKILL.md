---
name: template-setup
description: Initialize a new ACDH app created from the Nuxt application template. Use when asked to set up or name a fresh template copy.
---

# Set up an ACDH Nuxt app

Start at the repository root. A fresh copy uses `@acdh-oeaw/app` in `package.json`.
Check for existing branding and deployment configuration before replacing defaults.

1. Gather the missing app details in one round. Ask for the package or repository name,
   supported locales and default locale, the app title and description in each locale, the
   Redmine service ID, and whether to keep the ACDH as publisher, with its social media
   links, and the social media links of the project itself, if it has any. Use any details
   already supplied. Production and development URLs, Kubernetes namespaces, and analytics
   settings can wait until they are available.
2. Set `commit` in `config/template.json` to the commit of the template the app was created from. Find
   it with steps 2 and 3 of the [`update-template` skill](../update-template/SKILL.md), so that later
   updates know where to start, and delete `features/` and `tests/available-features.test.ts`, which only the
   template needs. Apps add features from that commit. Commit this.
3. Update the package name, the `name` in `compose.yaml`, README title and description, and the locale catalogs in
   `i18n/messages/`. Update the site and manifest metadata and any starter-page copy that
   still names the template. If the user did not keep the ACDH as publisher, replace the
   `publisher` links in `app/config/social-media.config.ts`, and `DefaultLayout.meta.publisher`
   in the catalogs. Add profiles of the project itself to `project`. Replace logos and icons when the project supplies branding. Keep the
   translation catalog even for a single-locale app. For one language with unprefixed URLs, follow the [single-locale checklist](../../../docs/i18n.md#single-locale-apps),
   including its sitemap and Playwright changes.
4. Follow the [development](../../../docs/development.md) and
   [deployment](../../../docs/deployment.md) guides for configuration. Create `.env.local` from `.env.local.example` if it is missing.
   Set `NUXT_PUBLIC_APP_SERVICE_ID` to the Redmine service ID. Installing dependencies and
   validation in CI fail without it, so ask for it instead of using a placeholder.
   Record any missing GitHub environment settings in the handoff. Production URL and
   crawler policy are build inputs. Keep changes to remote settings within the user's
   requested scope and have operators enter secrets through their usual secret store.
5. Ask who receives reports of accessibility barriers, by default the ACDH helpdesk, and set the address and today's date in
   `app/config/accessibility-statement.config.ts`. List comparing the
   [accessibility statement](../../../docs/app-shell.md#accessibility-statement) with the finished app in the handoff.
6. Add [optional features](../../../docs/integrations.md) only when requested, with the
   [`template-features` skill](../template-features/SKILL.md). Commit each on its own.
   Apps can still add others later.
7. Run `pnpm install`, `pnpm run format:check`, `pnpm run lint:check`,
   `pnpm run styles:check`, `pnpm run types:check`, and `pnpm test`. Use the
   [Docker E2E workflow](../../../docs/testing.md#visual-tests) to verify the production
   build and browser tests. It builds the app itself, and starts it on a free port.
   If branding or routing changes affect screenshots, regenerate them using the documented
   snapshot workflow and review the changes before accepting them.

Summarize the app changes, checks run, and any settings still needed before first deployment.
