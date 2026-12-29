# Vitest

For tests of components and composables which need Nuxt, with
[Nuxt Test Utils](https://nuxt.com/docs/4.x/getting-started/testing). The [existing tests](../testing.md) stay as
they are.

## Add

1. Install the packages:

   ```bash
   pnpm add -D vitest @nuxt/test-utils @vue/test-utils happy-dom
   ```

2. Create `vitest.config.ts`. It only includes `tests/nuxt/`, because the other tests in `tests/` run with
   Node.js:

   ```ts
   import { defineVitestProject } from "@nuxt/test-utils/config";
   import { defineConfig } from "vitest/config";

   export default defineConfig({
   	test: {
   		projects: [
   			await defineVitestProject({
   				test: {
   					name: "nuxt",
   					include: ["tests/nuxt/**/*.test.ts"],
   					environment: "nuxt",
   				},
   			}),
   		],
   	},
   });
   ```

3. Add the script `"test:nuxt": "vitest run"` to `package.json`, and run it in
   [`validate.yaml`](../../.github/workflows/validate.yaml), where the environment variables are set. Locally, they
   are read from `.env.test`, which can be a copy of [`.env.local.example`](../../.env.local.example). Git does
   not ignore this file, so don't put secrets in it.
4. Add a test which renders a component with `mountSuspended` from `@nuxt/test-utils/runtime`.

## Verify

`pnpm run test:nuxt`, `pnpm test` and `pnpm run types:check` pass, and `pnpm test` does not run the new tests.

## Remove

Remove `tests/nuxt/`, the config, the script, the step in CI, and the packages.
