# CMS pages

For editorial pages, like an about or help page, which editors write in an external CMS. For a CMS which is part of the app,
add the [`cms` feature](../integrations.md#add-and-remove) instead. The build fetches the published
pages, so the app does not depend on the CMS when it runs.

First check that the CMS has an API for published content, supports the locales of the app, and can trigger a
GitHub workflow when content changes.

## Add

1. Add a build script which fetches the published entries, validates them, and writes the fields which the app
   needs to a file: locale, slug, title, description and body. Let it fail when an entry is invalid, so that
   incomplete content is not deployed. Pass a read-only credential
   [as a build secret](../deployment.md#docker-image), and add the script to the
   [`.dockerignore`](../integrations.md#files-in-the-docker-build).
2. Render the entries in a page like `app/pages/info/[slug].vue`. Look them up by the active locale,
   [respond with 404](../app-shell.md#errors) for unknown slugs, and set the [metadata](../app-shell.md#metadata) from
   the entry. Prefer structured content to HTML, which must be sanitized before rendering it with `v-html`.
3. Create the list of paths once, like `/en/info/about` and `/de/info/ueber-uns`, and use it for both
   [`nitro.prerender.routes`](https://nitro.build/docs/prerendering) and the
   [sitemap](../app-shell.md#sitemap).
4. Run the deployment workflow when content is published or unpublished.

## Verify

- The build has the expected pages and sitemap entries, and no drafts, also not in the payload of the page.
- An unpublished page is gone after the next build.

## Remove

Remove the pages, their paths, the build script and the workflow trigger, and revoke the credential.
