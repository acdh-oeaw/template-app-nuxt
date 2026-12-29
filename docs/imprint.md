# Imprint

The imprint page shows the text of the [ACDH imprint service](https://github.com/acdh-oeaw/imprint-service)
for the service ID in `NUXT_PUBLIC_APP_SERVICE_ID`. With `NUXT_PUBLIC_APP_IMPRINT_CUSTOM_CONFIG=enabled`,
the text uses the settings of the service issue in Redmine, otherwise it is the default imprint.

The page gets the text from [`server/api/imprint/[locale].get.ts`](../server/api/imprint/[locale].get.ts),
which requests the service. Responses are cached for an hour, and afterwards refreshed in the background,
so changes in Redmine can take a while to show. For [static hosting](./deployment.md#static-hosting), the
text is included in the build instead.

The [end-to-end tests](./testing.md#end-to-end-tests) use a stand-in for the imprint service.
