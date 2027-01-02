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

The conventions for code, like how to import, are in [`AGENTS.md`](../AGENTS.md). To add a page, see
[App shell](./app-shell.md#add-a-page).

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

After adding a feature, or an update from the template, `.env.local.example` can have new variables. Add them to
`.env.local`, without changing the variables which it has, with:

```bash
pnpm run env:sync
```

For validation and deployments, set them in GitHub, see
[Set up deployments](./deployment.md#set-up-deployments).

Each ACDH deployment environment gets its own build. Supply the settings above in
`.env.local`, in the build environment, or as a Docker build secret. The
[Valibot schema](../config/environment.ts) validates them when Nuxt loads its configuration.
App code reads the public values through `useAppConfig()`.
[Nuxt App Config](https://nuxt.com/docs/5.x/directory-structure/app/app-config)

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
[Nuxt Runtime Config validation](https://nuxt.com/docs/5.x/guide/going-further/runtime-config#validating-with-a-schema)

## Local services

[`compose.yaml`](../compose.yaml) has the services which the app can use in local development, like
[Jaeger](./tracing.md#local-development). [Optional features](./integrations.md) add theirs. Start all of them, or only
some by name, with:

```bash
docker compose up --detach
```

They are only reachable from the same computer. Stop them with `docker compose down`, which keeps their data. Add
`--volumes` to delete it.

The `name` in the file keeps containers and volumes of different apps apart, so it should be the name of the repository.
Apps use the same ports, so stop the services of one before starting those of another.

## Continuous integration

[`validate.yaml`](../.github/workflows/validate.yaml) runs the static checks, unit tests and end-to-end tests
on pull requests to `main` and `development`, and on pushes to these branches, which then
[deploy](./deployment.md). In the template, they also run with each
[optional feature](./integrations.md#add-and-remove). Pull requests also build the Docker image, without pushing it, because the
end-to-end tests don't use the `Dockerfile`.

[`screen-reader.yaml`](../.github/workflows/screen-reader.yaml) runs the
[screen reader tests](./testing.md#screen-reader-tests) on its own, and does not hold up deployments.

The job "All checks" passes when all others did. It is the only one to require in the
[ruleset](./deployment.md#protect-the-environments), because the names of the others can change.

## Security headers

[`nuxt.config.ts`](../nuxt.config.ts) sets `x-content-type-options`, `referrer-policy`, and a
`content-security-policy` which only lets the app itself embed its pages. To allow another site to embed them,
add it to `frame-ancestors`. The ingress sets `strict-transport-security`.

The policy does not limit scripts, so it does not protect from cross-site scripting.
