# development documentation

## prerequisites

- [node.js 26.x](https://nodejs.org/en/download)
- [pnpm 12.x](https://pnpm.io/installation)

> [!TIP]
>
> you can use `pnpm` to install the required node.js version with `pnpm runtime set node 26`

## environment variables

set required environment variables in `.env.local`:

```bash
cp .env.local.example .env.local
```

| environment variable                     | required | default    | description                              |
| ---------------------------------------- | -------- | ---------- | ---------------------------------------- |
| NUXT_PUBLIC_APP_BASE_URL                 | true     |            | deployment base url                      |
| NUXT_PUBLIC_APP_BOTS                     | false    | "disabled" | indexing by web crawlers                 |
| NUXT_PUBLIC_APP_GOOGLE_SITE_VERIFICATION | false    |            | google search console property           |
| NUXT_PUBLIC_APP_IMPRINT_CUSTOM_CONFIG    | false    | "disabled" | enable Redmine-backed imprint settings   |
| NUXT_PUBLIC_APP_IMPRINT_SERVICE_BASE_URL | true     |            | acdh imprint service base url            |
| NUXT_PUBLIC_APP_MATOMO_BASE_URL          | false    |            | acdh matomo analytics base url           |
| NUXT_PUBLIC_APP_MATOMO_ID                | false    |            | acdh matomo analytics id                 |
| NUXT_PUBLIC_APP_SERVICE_ID               | false    |            | acdh service id for the imprint endpoint |

also, set environment variables required by [validation](../.github/workflows/validate.yaml) and
[deployment](../.github/workflows/build-deploy.yaml) github actions. use
["variables"](https://github.com/acdh-oeaw/template-app-nuxt/settings/variables/actions) for every
environment variable prefixed with `NUXT_PUBLIC_`, and
["secrets"](https://github.com/acdh-oeaw/template-app-nuxt/settings/secrets/actions) for all others.

Each ACDH deployment environment gets its own build. Set `NUXT_PUBLIC_APP_BASE_URL` and
`NUXT_PUBLIC_APP_BOTS` before building. Changing either setting requires a rebuild so that page
metadata, `robots.txt`, and the sitemap use the same deployment settings.

The remaining application settings are declared as
[runtime config schemas](https://nuxt.com/docs/4.x/guide/going-further/runtime-config) in
[`nuxt.config.ts`](../nuxt.config.ts). Nuxt generates types from them, and validates the runtime
config at build time and when the server starts, so invalid or missing settings fail early.
Environment variables present at build time are embedded as defaults and can be overridden at
runtime. Read settings with `useRuntimeConfig()` (in Nitro handlers, import it from
`nuxt/server`).

Nuxt validates types, enums, and required keys; URL formats and ID patterns in the schemas are not
enforced. Empty Matomo and service IDs are allowed; analytics is disabled when its URL or ID is
empty. Use a service ID of `1` with custom config disabled for the generic disclosure.

## local development

install dependencies:

```bash
pnpm install
```

run a development server on <http://localhost:3000>:

```bash
pnpm run dev
```

Import Vue APIs from `vue`, Nuxt app APIs from `#app`, and server helpers from `nuxt/server`.
Import template-owned components and composables by path. For module APIs exposed by Nuxt, use
explicit imports from `#imports` or `#components`.

## how to test

generate a production build and run end-to-end tests with:

```bash
pnpm run build
pnpm run test:e2e
```

`pnpm test` tests the CI snapshot update script. The e2e server starts the built output directly
and removes `NUXT_PUBLIC_APP_*` runtime overrides, so it tests the embedded build defaults used by
Docker. To exercise analytics locally, set a Matomo URL and ID before both building and testing;
the browser test intercepts tracking requests. CI supplies test defaults when analytics settings
are absent, so the analytics regression is always exercised.

visual tests run in the same Ubuntu 26.04 x86-64 Playwright container locally and in CI.
ordinary runs never create or update baselines. with Docker Engine (or Docker Desktop) and Docker
Compose v2 installed, use:

```bash
pnpm run test:e2e:docker
pnpm run test:e2e:update-snapshots
pnpm run test:e2e:update-snapshots --project chromium
```

the snapshot command updates changed and missing visual baselines in `e2e/snapshots`. the Docker
command accepts other Playwright options as well. x86-64 emulation on ARM hosts can make runs slower.

the test Compose configuration lives in [`e2e/docker/compose.yaml`](../e2e/docker/compose.yaml),
alongside the test Dockerfile and runner script. app service configurations can live separately;
the test commands select their Compose file explicitly.

the source is mounted read-only and copied into a temporary container directory, including local
`.env` files. dependencies and build output stay isolated. snapshots, `playwright-report`, and
`test-results` are written back to the checkout. the container is removed after the run. the wrapper
uses the current user's UID/GID; `DOCKER_UID` and `DOCKER_GID` can override them.

use the same imprint and analytics settings as CI in `.env.local` or the shell environment. shell
values are forwarded to the container. the container sets the base URL to `http://localhost:3000`
and disables bots and custom imprints to match validation. GitHub validation uses the ACDH
imprint service by default with service ID `1` to request the generic imprint.

open the saved HTML report with `pnpm exec playwright show-report playwright-report/html`.

for an authoritative run on GitHub Actions, install and authenticate the GitHub CLI, commit all
changes, and push the current branch to `origin`, then run:

```bash
pnpm run test:e2e:update-snapshots:ci
```

this dispatches the validation workflow with snapshot updates enabled, waits for it to succeed, and
replaces local baselines with its snapshot artifact. it requires a clean checkout and checks that
`origin` matches HEAD. failed runs, missing downloads, empty artifacts, and local changes during the
run leave existing baselines intact. review and commit downloaded changes. the workflow must first
be present on the repository's default branch for GitHub to allow manual dispatch. snapshot artifacts
are retained for seven days; manual snapshot runs do not deploy the app.

Docker images receive exact node.js and pnpm versions resolved from the ranges in `package.json`'s
`devEngines` fields. in ci, `pnpm/setup` resolves them; locally, the e2e wrapper uses the versions of
the running `node` and `pnpm`, which pnpm keeps in sync with `devEngines`. Playwright uses its
installed version. `NODE_VERSION`, `PNPM_VERSION`, and `PLAYWRIGHT_VERSION` environment variables
can override the test image versions.

production image builds receive `NODE_VERSION` and `PNPM_VERSION` automatically in the deployment
workflow. direct `docker build` calls must pass those two build arguments explicitly. for example:

```bash
docker build \
  --build-arg NODE_VERSION="$(node -p process.versions.node)" \
  --build-arg PNPM_VERSION="$(pnpm --version)" \
  --build-arg NUXT_PUBLIC_APP_BASE_URL=http://localhost:3000 \
  --build-arg NUXT_PUBLIC_APP_IMPRINT_SERVICE_BASE_URL=https://imprint.acdh.oeaw.ac.at \
  .
```

## Single-locale apps

Use this checklist when adapting the template to one language with unprefixed page URLs. Keep
`@nuxtjs/i18n`, the message catalog, and existing translation calls so the app can add languages
later. The base template continues to use localized routes.

1. In [the locale config](../app/config/i18n.config.ts), keep the descriptor for the chosen
   locale and set `defaultLocale` to its code. Keep the corresponding JSON catalog. If you
   remove `en.json`, point the `Messages` type import at the catalog you kept.
2. In [Nuxt config](../nuxt.config.ts), set `i18n.strategy` to `"no_prefix"` and
   `i18n.detectBrowserLanguage` to `false`. Keep the existing `defaultLocale`, `locales`,
   and `langDir` settings. [Nuxt i18n routing strategies](https://i18n.nuxtjs.org/docs/guide/)
3. Remove `<LocaleSwitcher />` and its import from [the header](../app/components/app-header.vue). Keep
   passing the active locale to integrations such as the imprint service. The localized Open Graph
   image is an asset and can keep its locale in the URL.
4. Include `/` in the sitemap. The template's [route collector](../build/site-metadata.ts)
   skips `/` because it serves as a locale redirect in the base template. In a single-locale
   app, allow the concrete home route through the collector and preserve `/` when trimming
   trailing slashes. Supply unprefixed pathnames for any dynamic sitemap entries.
5. Update the [Playwright fixtures and tests](../e2e/) to visit `/` and `/imprint`.
   Replace the redirect and locale-switch tests with assertions for the chosen language and
   unprefixed URLs. Keep coverage for imprint success and errors, the canonical URL, and the
   sitemap. With only one configured locale, remove the now-unused `@ts-expect-error` in
   the [Playwright i18n fixture](../e2e/lib/fixtures/i18n.ts). Refresh visual baselines after
   removing the switcher. When testing the home page's canonical and `og:url` values,
   account for Nuxt i18n serializing the site origin without the final `/`.

Verify with `pnpm run types:check`, `pnpm run build`, and `pnpm run test:e2e`. Check that
`/` and `/imprint` render the chosen language regardless of browser language, that the
canonical links and sitemap use unprefixed URLs, and that the advertised Open Graph image loads.

## sitemap

The sitemap includes concrete localized Nuxt page routes. To include dynamic pages, configure
`dynamicSitemapPaths` in [Nuxt config](../nuxt.config.ts). Return concrete localized pathnames
such as `/en/projects/example` and `/de/projekte/beispiel`. The function can be async and runs
during the build, so any data it needs must be available to the build. Use the same pathnames
as the public routes and include each language version that should be indexed.

## Optional integrations

Follow the [integration recipes](./integrations.md) to add CMS-backed static pages, an OpenAPI
client with Vue Query, or Typesense search to an existing app.

## how to deploy

Configure the GitHub environment before the first deployment. Pushes to `main` use
`production`. A manually dispatched build from `develop` uses `development`.

- Set the ACDH imprint endpoint through `NUXT_PUBLIC_APP_IMPRINT_SERVICE_BASE_URL`. Set
  `NUXT_PUBLIC_APP_IMPRINT_CUSTOM_CONFIG=enabled` if the project uses Redmine imprint settings.
- Set `NUXT_PUBLIC_APP_MATOMO_BASE_URL` and `NUXT_PUBLIC_APP_MATOMO_ID` to enable analytics.

- ask a sysadmin to create a new acdh kubernetes project.
- create a new namespace in that project via [rancher](https://rancher.acdh-dev.oeaw.ac.at), and set
  the `KUBE_NAMESPACE` github variable to that namespace.
- adjust the [`app_name`](../.github/workflows/build-deploy.yaml#L36), which will be the name of the
  deployment in the above namespace.
- optionally set the `PUBLIC_URL` github variable to the application's public url (e.g.
  "https://my-app.acdh-dev.oeaw.ac.at"), and set the `KUBE_INGRESS_BASE_DOMAIN` to the public url's
  base domain (e.g. "acdh-dev.oeaw.ac.at").
- when deploying to a production domain (i.e. a domain not ending in "acdh-dev.oeaw.ac.at"), set
  `HELM_UPGRADE_EXTRA_ARGS` to
  `--set 'ingress.annotations.cert-manager\.io/cluster-issuer=acdh-prod'` for "acdh.oeaw.ac.at"
  domains, or to `--set 'ingress.annotations.cert-manager\.io/cluster-issuer=letsencrypt-prod'` for
  any other non-oeaw domains, and ensure `KUBE_INGRESS_BASE_DOMAIN` is set correctly.
- create a service issue in the acdh [redmine](https://redmine.acdh.oeaw.ac.at) issue tracker, and
  set the `SERVICE_ID` github variable to the issue number. this should match the
  `NUXT_PUBLIC_APP_SERVICE_ID` variable in your `.env.local` file.
- ensure required build args (prefixed with `NUXT_PUBLIC_`) are referenced in both the
  [`Dockerfile`](../Dockerfile), as well as the [validation](../.github/workflows/validate.yaml) and
  [deployment](../.github/workflows/build-deploy.yaml) pipelines, and set as
  [github variables](https://github.com/acdh-oeaw/template-app-nuxt/settings/variables/actions).
- ensure required runtime environment variables are referenced in the
  [validation](../.github/workflows/validate.yaml) and
  [deployment](../.github/workflows/build-deploy.yaml) pipelines, and set as
  [github secrets](https://github.com/acdh-oeaw/template-app-nuxt/settings/secrets/actions). github
  secrets need to be prefixed with `K8S_SECRET_` to be automatically copied to the runtime
  environment. in case you need secrets in the docker build context, you can
  [mount a secret in the Dockerfile](https://docs.docker.com/build/building/secrets/).
- the `NUXT_PUBLIC_APP_BOTS` variable defaults to "disabled", which signals to web crawlers that the
  website should not be indexed. Responses set an `x-robots-tag: noindex, nofollow` header.
  `robots.txt` allows all crawlers to fetch pages so they can see that header. For production
  domains outside `acdh-dev.oeaw.ac.at`, set this variable to "enabled".
- to enable runtime override of public `runtimeConfig` build values through runtime env vars note
  the
  [naming conventions](https://nuxt.com/docs/guide/going-further/runtime-config#environment-variables).

- ensure both the github repository, and the
  [package registry](https://github.com/orgs/acdh-oeaw/packages/container/my-app/settings) is set to
  public.

if everything is set up correctly, every git push to the `main` branch will create a new deployment
if the validation pipeline passes.

you can reference the [template repository](https://github.com/acdh-oeaw/template-app-nuxt) for a
working setup.
