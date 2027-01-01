# CMS

Editors write content at `/admin`, with [`@acdh-oeaw/cms`](https://github.com/acdh-oeaw/cms), which is part of the app. It
stores content as JSON files in [`content/`](../content/), in the repository of the app, so there is no database. The
[news pages](../app/pages/news/index.vue) are an example.

## Local development

Without any settings, the admin interface signs in a local user, and changes the files in [`content/`](../content/). Drafts
are in `.cms/`, which git ignores. Signing in returns to `NUXT_PUBLIC_APP_BASE_URL`, so the development server must run on its
port.

## Content

[`shared/cms/config.ts`](../shared/cms/config.ts) defines the types of content and their fields. The
[documentation of the CMS](https://github.com/acdh-oeaw/cms/blob/main/packages/cms/docs/content.md) describes all fields,
and which changes need changes to existing content. Make these in the same commit, and check that the content matches,
which CI does as well:

```bash
pnpm run content:check
```

Drafts are not checked, so publish or discard them before.

To add a type of content:

1. Add a collection to the config, with the path of its pages as `preview`.
2. Add api routes like those in [`server/api/content/`](../server/api/content/). Anyone can request them, so only
   return what the page shows.
3. Add the pages, like those in [`app/pages/news/`](../app/pages/news/). Pass `preview` on to the api, so that editors can
   preview drafts.

Published entries with a `preview` are in the [sitemap](./app-shell.md#sitemap), which is therefore created on request, and
not in the build. An entry which is not translated to a language responds with 404 in this language.

The latest 20 published news are also in an RSS feed for each language, at [`/en/rss.xml`](../server/routes/[locale]/rss.xml.get.ts),
for feed readers and other websites. To add other types of content, read them there as well, and sort all entries by date.
To remove the feed, delete the route, its link in the [layout](../app/layouts/default.vue), the one with the kind `rss` in
[`social-media.config.ts`](../app/config/social-media.config.ts), and its test.

Name and logo of the admin interface are in [`config/cms.ts`](../config/cms.ts).

## Deployments

The app reads content from the `main` branch on GitHub, and publishing commits to it. The app shows changes after a few
seconds, also those which were pushed. They need no deployment, so pushes which only change `content/` don't run the
[workflows](../.github/workflows/).

1. Create a
   [fine-grained access token](https://github.com/settings/personal-access-tokens/new) which only has access to the
   repository of the app, with the permission to read and write "Contents".
2. Add the owner of the token to the bypass list of the [ruleset](./deployment.md#protect-the-environments), which
   otherwise only allows changes of `main` with a pull request. They can then also push other changes to it.
3. Create an OAuth app in the settings of the GitHub organization, with the callback URL
   `https://my-app.acdh-dev.oeaw.ac.at/api/cms/auth/callback`. Each environment needs its own.
4. Set the [variables and secrets](./deployment.md#variables-and-secrets), the secrets on each environment:

   ```bash
   gh variable set K8S_SECRET_NUXT_CMS_GITHUB_REPOSITORY --body "acdh-oeaw/my-app"
   gh secret set K8S_SECRET_NUXT_CMS_GITHUB_TOKEN --env production
   gh variable set K8S_SECRET_NUXT_CMS_GITHUB_CLIENT_ID --env production
   gh secret set K8S_SECRET_NUXT_CMS_GITHUB_CLIENT_SECRET --env production
   openssl rand -hex 32 | gh secret set K8S_SECRET_NUXT_CMS_SESSION_SECRET --env production
   ```

The app does not start without the repository. When the token expires, it cannot read content anymore, so replace it
before.

All environments use the content on `main`, so what editors publish in `development` is also shown in `production`.

Drafts and comments are on branches of their own. Everyone who can read the repository can read them, so in a public
repository, they are public. Comments are on `cms/comments`, with the names and email addresses of their authors, and stay in
its history when they are deleted. Don't merge or delete these branches, and exclude them from anything which cleans up old
branches.

The CMS needs a server, so it does not work with [static hosting](./deployment.md#static-hosting).

## Access

Roles come from the repository. People with the role "Maintain" or "Admin" publish, and people with
the role "Write" save drafts, and request reviews. Nobody else can sign in.

To list who can publish instead, set `NUXT_CMS_EDITORS` to their GitHub logins, separated by commas.

## Remove

Run `pnpm run feature remove cms`, see [optional features](./integrations.md#add-and-remove). Then update the
[snapshots](./testing.md#visual-tests), delete the OAuth apps, revoke the token, and remove its owner from the bypass list of
the ruleset. Content which was added to `content/`, and the branches with drafts and comments, stay until you delete them.
