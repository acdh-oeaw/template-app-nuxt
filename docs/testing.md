# Testing

Run the static checks, and the unit tests, with:

```bash
pnpm run format:check
pnpm run lint:check
pnpm run styles:check
pnpm run types:check
pnpm test
```

## End-to-end tests

Install the browsers once, and after updating Playwright, and run end-to-end tests with:

```bash
pnpm run test:e2e:install
pnpm run test:e2e --grep-invert @visual
```

Without `--grep-invert @visual`, this includes the [visual tests](#visual-tests), whose snapshots only match
in the container.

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

The app is built with a [stand-in](../e2e/lib/stand-in-server.ts) for the Matomo server, the imprint
service and the OpenTelemetry collector, so tests never send data to a real one, and don't fail when a service is unavailable. It
is a server and not a Playwright route, because the app requests the imprint on the server, and routes
[disable the http cache](https://playwright.dev/docs/api/class-browsercontext#browser-context-route)
of the browser.

## Accessibility tests

The [accessibility tests](../e2e/tests/app/accessibility.test.ts) check every page with axe, in light and dark
mode, and on narrow screens. This includes the
[target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) of at least 24 by 24 pixels,
but the check also accepts smaller targets with enough space around them. Give links outside of text padding, so
that they have the size themselves.

## Screen reader tests

The [screen reader tests](../e2e/screen-reader/app.test.ts) check what [NVDA](https://www.nvaccess.org) says in Chrome,
like when navigating to another page, with [Guidepup](https://www.guidepup.dev). They cover how the parts of
the app work together, so don't add one for each page.

NVDA only runs on Windows, so they have their own [workflow](../.github/workflows/screen-reader.yaml), which runs on pull
requests. It is not a required check, because screen readers sometimes miss a key press. When a test fails, look at
`spoken-phrases.txt` in its report, which has everything that NVDA said. On Windows, run them with:

```bash
pnpm dlx @guidepup/setup setup
pnpm dlx @guidepup/setup install nvda
pnpm run test:e2e:screen-reader
```

The setup changes settings of Windows, and tests need the keyboard and the focused window, so don't use the computer
while they run.

## Visual tests

Visual tests run in the same Ubuntu 26.04 x86-64 Playwright container locally and in CI.
Ordinary runs never create or update baselines. With Docker Engine (or Docker Desktop) and Docker
Compose v2 installed, use:

```bash
pnpm run test:e2e:docker
pnpm run test:e2e:update-snapshots
pnpm run test:e2e:update-snapshots --project chromium
```

Add `data-snapshot-ignore` to elements whose content changes over time, like the year in the footer. Snapshots
leave their space empty, with the styles in [`snapshots.css`](../e2e/lib/snapshots.css).

The snapshot command runs tests tagged `@visual` and updates changed and missing baselines in
`e2e/snapshots`. The Docker command accepts other Playwright options as well. x86-64 emulation on ARM
hosts can make runs slower.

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

The image receives exact Node.js and pnpm versions resolved from the ranges in `package.json`'s
`devEngines` fields. In CI, `pnpm/setup` resolves them, locally, the e2e wrapper uses the versions of
the running `node` and `pnpm`, which pnpm keeps in sync with `devEngines`. Playwright uses its
installed version. `NODE_VERSION`, `PNPM_VERSION`, and `PLAYWRIGHT_VERSION` environment variables
can override the test image versions.

Open the saved HTML report with `pnpm exec playwright show-report playwright-report/html`.

### Update snapshots on GitHub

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
