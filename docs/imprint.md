# Imprint

The imprint page shows the text of the [ACDH imprint service](https://github.com/acdh-oeaw/imprint-service)
for the service ID in `NUXT_PUBLIC_APP_SERVICE_ID`. With `NUXT_PUBLIC_APP_IMPRINT_CUSTOM_CONFIG=enabled`,
the text uses the settings of the service issue in Redmine, otherwise it is the default imprint.

The page gets the text from [`server/api/imprint/[locale].get.ts`](../server/api/imprint/[locale].get.ts),
which requests the service. Responses are cached for an hour, and afterwards refreshed in the background,
so changes in Redmine can take a while to show. For [static hosting](./deployment.md#static-hosting), the
text is included in the build instead.

The [end-to-end tests](./testing.md#end-to-end-tests) use a stand-in for the imprint service.

## Remove

Websites need an imprint, so only remove the page when another imprint covers the app, and link to that one in the
[footer](../app/components/app-footer.vue).

1. Delete `app/pages/imprint.vue`, `app/components/imprint.vue`, `server/api/imprint/`, `config/imprint-prerender.ts`,
   `e2e/lib/fixtures/imprint-page.ts`, `e2e/tests/pages/imprint.test.ts` with its snapshots, and this page.
2. Remove `imprintPrerender` and the route rule for `/api/imprint/**` from `nuxt.config.ts`, and `ImprintPage` from the
   messages.
3. Remove the imprint variables from `config/environment.ts`, `.env.local.example`, `e2e/lib/environment.ts`,
   `e2e/docker/compose.yaml`, and both workflows in `.github/workflows/`. `build-deploy.yaml` also checks that
   the URL of the service is set. Keep `SERVICE_ID`, which labels the deployed pods.
4. Remove `createImprintPage` from `e2e/lib/test.ts`, the page from `e2e/lib/pages.ts`, and the imprint from `e2e/lib/stand-in-server.ts`.
5. The tests in `e2e/tests/app/` use the imprint as second page, so change them to another page of the app. Two of them
   need a page which loads data. If there is none, remove the test of the error page in `accessibility.test.ts`, and
   only expect two spans in `tracing.test.ts`.
6. Remove the imprint from the other documentation, delete the GitHub variables, and update the
   [snapshots](./testing.md#visual-tests).
