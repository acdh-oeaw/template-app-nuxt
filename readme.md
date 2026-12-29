# App template

Template repository for Nuxt apps at the ACDH.

## Getting started

Create `.env.local`, and set `NUXT_PUBLIC_APP_SERVICE_ID` to the number of the service issue in Redmine:

```bash
cp .env.local.example .env.local
```

Then install dependencies, and start the development server:

```bash
pnpm install
pnpm run dev
```

In a new repository created from the template, ask an agent to set up the app. It follows the
[`template-setup` skill](./.agents/skills/template-setup/SKILL.md), which names the app, and replaces the
defaults of the template.

## Scripts

| Script                               | Purpose                                |
| ------------------------------------ | -------------------------------------- |
| `pnpm run dev`                       | Start the development server           |
| `pnpm run build`, `pnpm run start`   | Build and start the app                |
| `pnpm run format:fix`                | Format                                 |
| `pnpm run lint:fix`                  | Lint code                              |
| `pnpm run styles:fix`                | Lint styles                            |
| `pnpm run types:check`               | Check types                            |
| `pnpm test`                          | Run unit tests                         |
| `pnpm run test:e2e`                  | Run end-to-end tests                   |
| `pnpm run test:e2e:docker`           | Run end-to-end tests with visual tests |
| `pnpm run test:e2e:update-snapshots` | Update the snapshots of visual tests   |

## Documentation

[`docs/`](./docs/) describes how the app works, and [`AGENTS.md`](./AGENTS.md) has the conventions for its
code, also for people.

- [Development](./docs/development.md): local setup, environment variables, CI, and security headers
- [App shell](./docs/app-shell.md): layout, adding pages, metadata, the sitemap, color scheme, and social
  media links
- [Testing](./docs/testing.md): end-to-end and visual tests
- [Internationalization](./docs/i18n.md): adding locales, and apps in one language
- [Deployment](./docs/deployment.md): set up deployments, variables and secrets, domains, health
  checks, the Docker image, and static hosting
- [Logging](./docs/logging.md): the logger, credentials, and logs of deployments
- [Tracing](./docs/tracing.md): OpenTelemetry traces
- [Analytics](./docs/analytics.md)
- [Imprint](./docs/imprint.md)
- [Integrations](./docs/integrations.md): recipes for editorial pages, OpenAPI with Vue Query, Typesense
  search, and Vitest, which are not part of the template
- [Upgrading](./docs/upgrading.md): updates from the template, and of GitHub Actions

## License

The source code is licensed under the [MIT License](./license). This does not cover:

- Logos and icons, which belong to their respective owners, and are listed in the
  [license notice](./public/assets/images/license.txt). Remove or replace them when reusing this repository,
  unless their owners have authorised you to use them. Add new logos to
  [`public/assets/images/`](./public/assets/images/), and list icons in other folders in the notice.
- The Inter font in [`public/assets/fonts/`](./public/assets/fonts/), which is licensed under the
  [SIL Open Font License](./public/assets/fonts/license.txt).
