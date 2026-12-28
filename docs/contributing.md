# Development documentation

## Prerequisites

- [Node.js 26.x](https://nodejs.org/en/download)
- [pnpm 12.x](https://pnpm.io/installation)

> [!TIP]
>
> You can use `pnpm` to install the required Node.js version with `pnpm runtime set node 26`

## Environment variables

Set required environment variables in `.env.local`:

```bash
cp .env.local.example .env.local
```

Set `NUXT_PUBLIC_APP_SERVICE_ID` to the Redmine service issue number before installing dependencies.

| Environment variable                     | Required | Default    | Description                              |
| ---------------------------------------- | -------- | ---------- | ---------------------------------------- |
| NUXT_PUBLIC_APP_BASE_URL                 | true     |            | Deployment base URL                      |
| NUXT_PUBLIC_APP_BOTS                     | false    | "disabled" | Indexing by web crawlers                 |
| NUXT_PUBLIC_APP_GOOGLE_SITE_VERIFICATION | false    |            | Google Search Console property           |
| NUXT_PUBLIC_APP_IMPRINT_CUSTOM_CONFIG    | false    | "disabled" | Enable Redmine-backed imprint settings   |
| NUXT_PUBLIC_APP_IMPRINT_SERVICE_BASE_URL | true     |            | ACDH imprint service base URL            |
| NUXT_PUBLIC_APP_MATOMO_BASE_URL          | false    |            | ACDH Matomo analytics base URL           |
| NUXT_PUBLIC_APP_MATOMO_ID                | false    |            | ACDH Matomo analytics ID                 |
| NUXT_PUBLIC_APP_SERVICE_ID               | true     |            | ACDH service ID for the imprint endpoint |

Also, set environment variables required by [validation](../.github/workflows/validate.yaml) and
[deployment](../.github/workflows/build-deploy.yaml) GitHub Actions. Use
["variables"](https://github.com/acdh-oeaw/template-app-nuxt/settings/variables/actions) for every
environment variable prefixed with `NUXT_PUBLIC_`, and
["secrets"](https://github.com/acdh-oeaw/template-app-nuxt/settings/secrets/actions) for all others.

Each ACDH deployment environment gets its own build. Supply the settings above in
`.env.local`, in the build environment, or as a Docker build secret. The
[Valibot schema](../config/environment.ts) validates them when Nuxt loads its configuration.
App code reads the public values through `useAppConfig()`.
[Nuxt App Config](https://nuxt.com/docs/4.x/directory-structure/app/app-config)

> [!IMPORTANT]
>
> These settings are fixed at build time, so changing them requires a rebuild. Nuxt usually lets
> `NUXT_PUBLIC_*` variables override the public runtime config when the app starts, but these are not
> part of it, so setting them on a running container has no effect.

The site, imprint service, and Matomo URLs must use HTTP or HTTPS when supplied. The
Matomo ID must be a positive integer when supplied. Analytics is disabled when its URL
or ID is empty. The service ID is required and must be the Redmine service
issue number.

### Private runtime settings

The template defines no application secrets. When adding one, declare it under `runtimeConfig`
outside `public` and supply the matching `NUXT_*` variable when the container starts. For example,
declare `runtimeConfig.apiToken` and supply `NUXT_API_TOKEN`. Keep secret values out of app config
and the Docker build.

Declare a required schema for each required runtime setting. Nuxt checks required values,
types, and enums at startup. If a setting also needs a refinement such as a nonempty token,
reuse its Valibot schema to validate the resolved value in a server startup plugin.
[Nuxt Runtime Config validation](https://nuxt.com/docs/4.x/guide/going-further/runtime-config#validating-with-a-schema)

### Logging credentials

When adding a secret which could end up in a log record, like a field or header with a token, add its
name in lowercase to `redactedNames` in [`sanitize.ts`](../server/utils/sanitize.ts). It matches whole
names, in any case and at any depth, so `password` does not cover `dbPassword`.

## Local development

Install dependencies:

```bash
pnpm install
```

Run a development server on <http://localhost:3000>:

```bash
pnpm run dev
```

Import Vue APIs from `vue`, Nuxt app APIs from `#app`, and server helpers from `nuxt/server`.
Import template-owned components and composables by path. For module APIs exposed by Nuxt, use
explicit imports from `#imports` or `#components`.

## How to test

Run end-to-end tests with:

```bash
pnpm run test:e2e
```

Playwright builds the app into `.e2e` and starts it on a free port, so tests can run next to a dev
server, and in multiple apps at the same time. The base URL, and the settings for Matomo and the
imprint service are set in [`e2e/lib/environment.ts`](../e2e/lib/environment.ts), all others come from
`.env.local`.

To skip the build when only tests change, set `E2E_PORT` in `.env.local`, to a different port in
every app, and keep a test server running. The port after it is used as well. Restart the server
after changing the app.

```bash
pnpm run test:e2e:server
```

The app is built with a [stand-in](../e2e/lib/stand-in-server.ts) for the Matomo server and the imprint
service, so tests never send page views to a real one, and don't fail when a service is unavailable. It
is a server and not a Playwright route, because the app requests the imprint on the server, and routes
[disable the http cache](https://playwright.dev/docs/api/class-browsercontext#browser-context-route)
of the browser.

`pnpm test` runs the unit tests for scripts and configuration.

Visual tests run in the same Ubuntu 26.04 x86-64 Playwright container locally and in CI.
Ordinary runs never create or update baselines. With Docker Engine (or Docker Desktop) and Docker
Compose v2 installed, use:

```bash
pnpm run test:e2e:docker
pnpm run test:e2e:update-snapshots
pnpm run test:e2e:update-snapshots --project chromium
```

The snapshot command runs tests tagged `@visual` and updates changed and missing baselines in
`e2e/snapshots`. The Docker
command accepts other Playwright options as well. x86-64 emulation on ARM hosts can make runs slower.

The test Compose configuration lives in [`e2e/docker/compose.yaml`](../e2e/docker/compose.yaml),
alongside the test Dockerfile and runner script. App service configurations can live separately;
the test commands select their Compose file explicitly.

The source is mounted read-only and copied into a temporary container directory, including local
`.env` files. Dependencies and build output stay isolated. Snapshots, `playwright-report`, and
`test-results` are written back to the checkout. The container is removed after the run. The wrapper
uses the current user's UID/GID; `DOCKER_UID` and `DOCKER_GID` can override them.

Installing dependencies in the container validates the environment variables, so set the required ones
in `.env.local` or the shell environment. Shell values are forwarded to the container, which disables
bots and custom imprints to match validation. GitHub validation reads the service ID from the
`SERVICE_ID` GitHub repository variable.

Open the saved HTML report with `pnpm exec playwright show-report playwright-report/html`.

For an authoritative run on GitHub Actions, install and authenticate the GitHub CLI, commit all
changes, and push the current branch to `origin`, then run:

```bash
pnpm run test:e2e:update-snapshots:ci
```

This dispatches the validation workflow with snapshot updates enabled, waits for it to succeed, and
replaces local baselines with its snapshot artifact. It requires a clean checkout and checks that
`origin` matches HEAD. Failed runs, missing downloads, empty artifacts, and local changes during the
run leave existing baselines intact. Review and commit downloaded changes. The workflow must first
be present on the repository's default branch for GitHub to allow manual dispatch. Snapshot artifacts
are retained for seven days; manual snapshot runs do not deploy the app.

Docker images receive exact node.js and pnpm versions resolved from the ranges in `package.json`'s
`devEngines` fields. in ci, `pnpm/setup` resolves them; locally, the e2e wrapper uses the versions of
the running `node` and `pnpm`, which pnpm keeps in sync with `devEngines`. Playwright uses its
installed version. `NODE_VERSION`, `PNPM_VERSION`, and `PLAYWRIGHT_VERSION` environment variables
can override the test image versions.

Production image builds receive `NODE_VERSION` and `PNPM_VERSION` automatically in the deployment
workflow, as well as all GitHub variables starting with `NUXT_PUBLIC_`, in a file which is mounted as a
secret. Build secrets don't invalidate the Docker cache, so the hash of the file is a build argument.
Direct `docker build` calls must pass these explicitly. The file is run as a shell script, so quote
values with spaces or special characters. For example:

```bash
docker build \
  --build-arg NODE_VERSION="$(node -p process.versions.node)" \
  --build-arg PNPM_VERSION="$(pnpm --version)" \
  --build-arg BUILD_ENV_HASH="$(sha256sum .env.local | cut -d " " -f 1)" \
  --secret id=build_env,src=.env.local \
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
4. Include `/` in the sitemap. The template's [route collector](../config/site-metadata.ts)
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

## Sitemap

The sitemap includes concrete localized Nuxt page routes. To include dynamic pages, configure
`dynamicSitemapPaths` in [Nuxt config](../nuxt.config.ts). Return concrete localized pathnames
such as `/en/projects/example` and `/de/projekte/beispiel`. The function can be async and runs
during the build, so any data it needs must be available to the build. Use the same pathnames
as the public routes and include each language version that should be indexed.

## Optional integrations

Follow the [integration recipes](./integrations.md) to add CMS-backed static pages, an OpenAPI
client with Vue Query, Typesense search, or Vitest with Nuxt Test Utils to an existing app.

## Updates from the template

Apps are copies of the template, so they don't get its later changes by themselves. Ask an agent to
update the app with the [`update-template` skill](../.agents/skills/update-template/SKILL.md). It lists
what changed since the `commit` in [`config/template.json`](../config/template.json), and picks the
changes which concern the app. Apps created before the skill existed can copy its folder.

This relies on every commit on `main` of the template being one logical change.

## How to deploy

Configure the GitHub environment before the first deployment. Pushes to `main` deploy to
`production`, and pushes to `develop` deploy to `development`.

Set GitHub variables and secrets on the
[environment](https://github.com/acdh-oeaw/template-app-nuxt/settings/environments) when the value
would be wrong for another environment, even when there is only `production`. Set all others on the
repository. Environment values take precedence.

| Environment                                               | Repository                                 |
| --------------------------------------------------------- | ------------------------------------------ |
| `PUBLIC_URL`                                              | `SERVICE_ID`                               |
| `NUXT_PUBLIC_APP_BOTS`                                    | `KUBE_NAMESPACE`                           |
| `NUXT_PUBLIC_APP_MATOMO_ID`                               | `NUXT_PUBLIC_APP_IMPRINT_SERVICE_BASE_URL` |
| `HELM_UPGRADE_EXTRA_ARGS`                                 | `NUXT_PUBLIC_APP_IMPRINT_CUSTOM_CONFIG`    |
| `K8S_SECRET_*` which differ, e.g. API URLs or credentials | `NUXT_PUBLIC_APP_MATOMO_BASE_URL`          |

Validation does not run in an environment, so it can only read repository variables.

- Set the ACDH imprint endpoint through `NUXT_PUBLIC_APP_IMPRINT_SERVICE_BASE_URL`. Set
  `NUXT_PUBLIC_APP_IMPRINT_CUSTOM_CONFIG=enabled` if the project uses Redmine imprint settings.
- Set the `NUXT_PUBLIC_APP_MATOMO_BASE_URL` and `NUXT_PUBLIC_APP_MATOMO_ID` GitHub variables to enable
  analytics.

- Ask a sysadmin to create a new ACDH Kubernetes project.
- Create a new namespace in that project via [Rancher](https://rancher.acdh-dev.oeaw.ac.at), and set
  the `KUBE_NAMESPACE` GitHub variable to that namespace.
- Adjust the [`app_name`](../.github/workflows/build-deploy.yaml#L36), which will be the name of the
  deployment in the above namespace.
- Set the required `PUBLIC_URL` GitHub variable to the application's public URL (e.g.
  "https://my-app.acdh-dev.oeaw.ac.at").
- When deploying to a production domain (i.e. a domain not ending in "acdh-dev.oeaw.ac.at"), set
  `HELM_UPGRADE_EXTRA_ARGS` to
  `--set 'ingress.annotations.cert-manager\.io/cluster-issuer=acdh-prod'` for "acdh.oeaw.ac.at"
  domains, or to `--set 'ingress.annotations.cert-manager\.io/cluster-issuer=letsencrypt-prod'` for
  any other non-OEAW domains.
- Create a service issue in the ACDH [Redmine](https://redmine.acdh.oeaw.ac.at) issue tracker, and
  set the required `SERVICE_ID` GitHub repository variable to the issue number. Validation fails
  until it is set. The deployment workflow passes this value to the image build and uses it to label
  the deployed pods. Use the same value for
  `NUXT_PUBLIC_APP_SERVICE_ID` in your `.env.local` file.
- Set other variables of the [schema](../config/environment.ts) as
  [GitHub variables](https://github.com/acdh-oeaw/template-app-nuxt/settings/variables/actions). The
  deployment passes all variables starting with `NUXT_PUBLIC_` to the build. When adding a required
  variable, also set it in both places of the [validation](../.github/workflows/validate.yaml) pipeline.
- Ensure required runtime environment variables are referenced in the
  [validation](../.github/workflows/validate.yaml) and
  [deployment](../.github/workflows/build-deploy.yaml) pipelines, and set as
  [GitHub secrets](https://github.com/acdh-oeaw/template-app-nuxt/settings/secrets/actions). GitHub
  secrets need to be prefixed with `K8S_SECRET_` to be automatically copied to the runtime
  environment. In case the Docker build needs actual secrets, you can
  [mount another secret in the Dockerfile](https://docs.docker.com/build/building/secrets/).
- the `NUXT_PUBLIC_APP_BOTS` variable defaults to "disabled", which signals to web crawlers that the
  website should not be indexed. Responses set an `x-robots-tag: noindex, nofollow` header.
  `robots.txt` allows all crawlers to fetch pages so they can see that header. For production
  domains outside `acdh-dev.oeaw.ac.at`, set this variable to "enabled" on the `production` environment.
- ensure both the github repository, and the
  [package registry](https://github.com/orgs/acdh-oeaw/packages/container/my-app/settings) is set to
  public.

Actions are pinned to a commit, because the workflows handle secrets, and a tag can be moved. To update
one, replace the hash, and the version in the comment. When a tag is listed twice, use the hash of the
line ending with `^{}`:

```bash
git ls-remote --tags https://github.com/actions/checkout.git "v7*"
```

If everything is set up correctly, every Git push to the `main` branch will create a new deployment
if the validation pipeline passes.

You can reference the [template repository](https://github.com/acdh-oeaw/template-app-nuxt) for a
working setup.
