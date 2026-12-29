# Development

## Prerequisites

- [Node.js 26.x](https://nodejs.org/en/download)
- [pnpm 12.x](https://pnpm.io/installation)

> [!TIP]
>
> You can use `pnpm` to install the required Node.js version with `pnpm runtime set node 26`

## Local development

Create `.env.local` first, because installing dependencies validates the
[environment variables](#environment-variables):

```bash
cp .env.local.example .env.local
```

Install dependencies, and run a development server on <http://localhost:3000>:

```bash
pnpm install
pnpm run dev
```

Import Vue APIs from `vue`, Nuxt app APIs from `#app`, and server helpers from `nuxt/server`.
Import template-owned components and composables by path. For module APIs exposed by Nuxt, use
explicit imports from `#imports` or `#components`.

## Add a page

1. Add the page to `app/pages/`, like [`index.vue`](../app/pages/index.vue). Render its content in
   `<MainContent>`, with a `<PageTitle>`, and set its title with `usePageMetadata()`.
2. Add its text to every locale in [`i18n/messages/`](../i18n/messages/).
3. Link to it in the [header](../app/components/app-header.vue) or the
   [footer](../app/components/app-footer.vue).
4. Add it to the [accessibility tests](../e2e/tests/app/accessibility.test.ts), and to the expected
   [sitemap](#sitemap) in [`app.test.ts`](../e2e/tests/app/app.test.ts).

## Environment variables

Set environment variables in `.env.local`. `NUXT_PUBLIC_APP_SERVICE_ID` is the number of the service
issue in Redmine.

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

For validation and deployments, set them in GitHub, see
[Set up deployments](./deployment.md#set-up-deployments).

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

## Continuous integration

[`validate.yaml`](../.github/workflows/validate.yaml) runs the static checks, unit tests and end-to-end tests
on pull requests to `main` and `develop`, and on pushes to these branches, which then
[deploy](./deployment.md). Pull requests also build the Docker image, without pushing it, because the
end-to-end tests don't use the `Dockerfile`.

## Security headers

[`nuxt.config.ts`](../nuxt.config.ts) sets `x-content-type-options`, `referrer-policy`, and a
`content-security-policy` which only lets the app itself embed its pages. To allow another site to embed them,
add it to `frame-ancestors`. The ingress sets `strict-transport-security`.

The policy does not limit scripts, so it does not protect from cross-site scripting.

## Social media links

[`app/config/social-media.config.ts`](../app/config/social-media.config.ts) has two kinds of profiles, which are
linked in the footer, and added to the JSON-LD metadata as `sameAs`:

- `project`, for profiles of the project itself. It is empty in the template.
- `publisher`, for profiles of the publisher, whose name is `DefaultLayout.meta.publisher` in
  `i18n/messages/`.

Labels are in the messages as well. Icons are from the installed
[Lucide](https://icon-sets.iconify.design/lucide/) and
[Simple Icons](https://icon-sets.iconify.design/simple-icons/) collections.

## Sitemap

The sitemap includes concrete localized Nuxt page routes. To include dynamic pages, configure
`dynamicSitemapPaths` in [Nuxt config](../nuxt.config.ts). Return concrete localized pathnames
such as `/en/projects/example` and `/de/projekte/beispiel`. The function can be async and runs
during the build, so any data it needs must be available to the build. Use the same pathnames
as the public routes and include each language version that should be indexed.
