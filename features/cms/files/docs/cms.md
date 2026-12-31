# CMS

Editors write content at `/admin`, with [`@acdh-oeaw/cms`](https://github.com/acdh-oeaw/cms), which is part of the app. It
stores content as JSON files in a GitHub repository, so there is no database. The [news pages](../app/pages/news/index.vue)
are an example.

## Local development

Without any settings, the admin interface signs in a local user, and changes the files in [`content/`](../content/). Drafts
are in `.cms/`, which git ignores. Signing in returns to `NUXT_PUBLIC_APP_BASE_URL`, so the development server must run on its
port.

To use the content of a deployment, clone its repository, and set `NUXT_CMS_DIRECTORY` in `.env.local` to the path of the
clone.

## Content

[`shared/cms/config.ts`](../shared/cms/config.ts) defines the types of content and their fields. The
[documentation of the CMS](https://github.com/acdh-oeaw/cms/blob/main/packages/cms/docs/content.md) describes all fields,
and which changes need changes to existing content.

To add a type of content:

1. Add a collection to the config, with the path of its pages as `preview`.
2. Add api routes like those in [`server/api/content/`](../server/api/content/). Anyone can request them, so only
   return what the page shows.
3. Add the pages, like those in [`app/pages/news/`](../app/pages/news/). Pass `preview` on to the api, so that editors can
   preview drafts.

Published entries with a `preview` are in the [sitemap](./app-shell.md#sitemap), which is therefore created on request, and
not in the build. An entry which is not translated to a language responds with 404 in this language.

Name and logo of the admin interface are in [`config/cms.ts`](../config/cms.ts).

## Deployments

Content is in a repository of its own, because each change is a commit to its `main` branch. In the repository of the app,
these would start a deployment, and the [ruleset](./deployment.md#protect-the-environments) rejects them.

1. Create a repository, and copy `content/` to it. Everyone who can read the repository can also read drafts and comments.
2. Create a
   [fine-grained access token](https://github.com/settings/personal-access-tokens/new) which only has access to this
   repository, with the permission to read and write "Contents".
3. Create an OAuth app in the settings of the GitHub organization, with the callback URL
   `https://my-app.acdh-dev.oeaw.ac.at/api/cms/auth/callback`. Each environment needs its own.
4. Set the [variables and secrets](./deployment.md#variables-and-secrets) on each environment:

   ```bash
   gh variable set K8S_SECRET_NUXT_CMS_GITHUB_REPOSITORY --env production --body "acdh-oeaw/my-app-content"
   gh secret set K8S_SECRET_NUXT_CMS_GITHUB_TOKEN --env production
   gh variable set K8S_SECRET_NUXT_CMS_GITHUB_CLIENT_ID --env production
   gh secret set K8S_SECRET_NUXT_CMS_GITHUB_CLIENT_SECRET --env production
   openssl rand -hex 32 | gh secret set K8S_SECRET_NUXT_CMS_SESSION_SECRET --env production
   ```

The app does not start without the repository. It shows changes to the content after a few seconds, also those which were
pushed to the repository.

When the token expires, the app cannot read content anymore, so replace it before.

The CMS needs a server, so it does not work with [static hosting](./deployment.md#static-hosting).

## Access

Roles come from the repository with the content. People with the role "Maintain" or "Admin" publish, and people with
the role "Write" save drafts, and request reviews. Nobody else can sign in.

To list who can publish instead, set `NUXT_CMS_EDITORS` to their GitHub logins, separated by commas.

## Remove

Run `pnpm run feature remove cms`, see [optional features](./integrations.md#add-and-remove). Then update the
[snapshots](./testing.md#visual-tests), delete the OAuth apps, and revoke the token. The repository with the content stays
as it is.
