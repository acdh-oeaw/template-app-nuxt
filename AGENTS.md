The [readme](./readme.md) lists the scripts, and the documentation in `docs/` for how to develop, test and
deploy the app. Read the page of what you change, and update it with the change. Rules for code belong in
this file.

## Commands

Use `pnpm` for dependencies and scripts. Before finishing a change, run `pnpm run format:fix`,
`pnpm run lint:check`, `pnpm run styles:check`, `pnpm run types:check` and `pnpm test`, and the end-to-end
tests of what it affects.

## Code

- Auto-imports are disabled. Import Vue APIs from `vue`, Nuxt APIs from `#app` and `nuxt/server`, what modules
  add from `#imports` and `#components`, and files of the app by path, like
  `#/app/components/main-content.vue`
- Each page renders its content in `<MainContent>` from `app/components/main-content.vue`, not in `<main>`,
  because it is the target of the skip link
- UI components in `app/components/ui/` implement the interfaces in `interfaces.ts`, so that the component library behind
  them, `@ui-sdk/vue`, can be replaced. Only import the library there. Don't import files of the app or Nuxt APIs there, and
  don't expose types or options of the library
- Get all text which users see with `useTranslations()`, and add it to every locale in `i18n/messages/`
- Only add a comment for what the code doesn't show, like a reason or a constraint. For workarounds, link to
  the upstream issue
- In the template, don't add backwards compatibility for apps which were created from an earlier version, like
  fallbacks for old files or options. Apps adapt when they take over a change

## Errors

- Only catch errors you handle, and rethrow the rest. Pass the original error as `cause` when wrapping it
- In api routes, throw `createError()` with the status of the response
- Send credentials to other services in headers, never in search params, which end up in logs and traces

## Logging

Log in server code with `logger` from `server/utils/log.ts`, not with `console`. See `docs/logging.md`.

- When adding a secret that could end up in a log record, like a field or header with a token, add its
  name in lowercase to `redactedNames` in `server/utils/sanitize.ts`. It matches whole names, in any
  case and at any depth, so `password` doesn't cover `dbPassword`

## Tests

- Add an end-to-end test in `e2e/tests/` for behavior which depends on the browser or the framework, like
  routing, metadata or accessibility. Add a unit test in `tests/` for logic which runs without them. Don't test
  what dependencies already guarantee
- Add each new page to `e2e/lib/pages.ts`, which the tests of the sitemap and accessibility use
- Locate elements by role with `getByRole()`, not by element name or class
- Only update visual snapshots with `pnpm run test:e2e:update-snapshots`, which runs in a container, because
  other machines render differently. Review the changed images

## Commits and pull requests

- Use conventional commit messages, like `fix: set document language on error pages`. Pull requests are squash
  merged, so the title has the same format
- Keep each pull request to one logical change, with its tests and docs, because apps pick up changes of the
  template by commit
- In the description, explain what changes and why in a few lines
