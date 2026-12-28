# Analytics

[`app/plugins/analytics.client.ts`](../app/plugins/analytics.client.ts) tracks page views with
[Matomo](https://matomo.org), also after client-side navigations. It does not set cookies.

Analytics is enabled when both `NUXT_PUBLIC_APP_MATOMO_BASE_URL` and `NUXT_PUBLIC_APP_MATOMO_ID` are set.
Set the ID on the GitHub environment which should be tracked, usually only `production`.

The [end-to-end tests](./testing.md#end-to-end-tests) use a stand-in for the Matomo server.
