The [readme](./readme.md) lists the scripts, and the documentation for how to develop, test and deploy
the app.

## Logging

Log in server code with `logger` from `server/utils/log.ts`, not with `console`. See `docs/logging.md`.

- When adding a secret that could end up in a log record, like a field or header with a token, add its
  name in lowercase to `redactedNames` in `server/utils/sanitize.ts`. It matches whole names, in any
  case and at any depth, so `password` doesn't cover `dbPassword`
