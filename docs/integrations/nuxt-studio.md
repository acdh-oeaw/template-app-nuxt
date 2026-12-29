# Nuxt Studio

For editorial pages which are Markdown files in the repository, and edited in the browser with
[Nuxt Studio](https://nuxt.studio/setup). Publishing commits to GitHub, which deploys the app. Studio needs
server routes for the login, so it does not work with [static hosting](../deployment.md#static-hosting).

First decide whether editors may publish to the deployed branch, or whether changes need a review.

## Add

1. Add `@nuxt/content` and `nuxt-studio`, and define a page collection in `content.config.ts`. Add `content/` and
   `content.config.ts` to the [`.dockerignore`](../integrations.md#files-in-the-docker-build).
2. Query the content
   [on the server](https://content.nuxt.com/docs/utils/query-collection#server-side-usage), with
   `queryCollection(event, ...)` in an api route. Load it in the page with `useFetch`, and render it with
   `ContentRenderer`. Do the same for navigation and search, because queries in the browser download
   [SQLite and the whole collection](https://content.nuxt.com/docs/advanced/database).
3. Add the paths of the pages to `nitro.prerender.routes` and the [sitemap](../app-shell.md#sitemap).
4. Configure the repository, the branch and the OAuth callback of the deployed app for the
   [Git provider](https://nuxt.studio/git-providers). Pass the OAuth credentials as
   [runtime secrets](../development.md#private-runtime-settings).
5. If editors need previews of [drafts](https://content.nuxt.com/blog/studio-module-alpha), which are only stored
   in their browser, add a separate route for them which requires a login and queries content in the browser.

## Verify

- Visiting and navigating between public pages does not download SQLite or the collection.
- In the deployed app, an editor can log in and publish to the intended branch, and the change is deployed.
- Others cannot log in, and the branch protection allows the chosen workflow.

## Remove

Remove the `nuxt-studio` module and its OAuth configuration. Nuxt Content still renders the Markdown files.
