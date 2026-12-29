# Analytics

[`app/plugins/analytics.client.ts`](../app/plugins/analytics.client.ts) tracks page views with
[Matomo](https://matomo.org), also after client-side navigations. It does not set cookies.

Analytics is enabled when both `NUXT_PUBLIC_APP_MATOMO_BASE_URL` and `NUXT_PUBLIC_APP_MATOMO_ID` are set.
Set the ID on the GitHub environment which should be tracked, usually only `production`.

The [end-to-end tests](./testing.md#end-to-end-tests) use a stand-in for the Matomo server.

## Remove

To only disable analytics, leave out the variables. To remove the code:

1. Delete `app/plugins/analytics.client.ts`, `e2e/tests/app/analytics.test.ts` and this page.
2. Remove `@nuxt/scripts` from the modules in `nuxt.config.ts`, from `package.json` and from `pnpm-workspace.yaml`, unless
   the app loads other scripts with it.
3. Remove the Matomo variables from `config/environment.ts`, `.env.local.example` and `e2e/lib/environment.ts`, and the
   responses for Matomo from `e2e/lib/stand-in-server.ts`.
4. Remove Matomo from the other documentation, and delete the GitHub variables.
