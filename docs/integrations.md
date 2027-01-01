# Optional features

Some features are only needed by some apps, so they are not in the template. There are two kinds. Agents can add
and remove both with the [`template-features` skill](../.agents/skills/template-features/SKILL.md).

## Add and remove

The template has these in `features/`. They are complete, with tests and a page in the documentation. CI of the
template runs all checks and end-to-end tests with each one:

- `cms`: content which editors change at `/admin`, with [`@acdh-oeaw/cms`](https://github.com/acdh-oeaw/cms), and news
  pages as an example
- `contact-form`: contact page, which sends messages by email, with spam protection
- `navigation-drawer`: side panel for the navigation on small screens, which covers the page, instead of the menu below the
  header
- `search`: search page with [Typesense](https://typesense.org), and a script to index documents
- `vue-query`: [Vue Query](https://tanstack.com/query/latest/docs/framework/vue/overview) with server rendering, to
  cache, paginate and refresh data

```bash
pnpm run feature list
pnpm run feature add search
pnpm run feature remove search
```

[`config/template.json`](../config/template.json) has the commit of the template which the app is based on, and the
features which were added. The script fetches that commit, compares the template with and without the feature, and
merges the difference into the app, like git. So an app only gets conflicts where it changed the same code, and does not
need its own copy of `features/`. Resolve them, add the files with `git add`, and run the command again with
`--continue`. `add` also prints what is left to do.

The [`update-template` skill](../.agents/skills/update-template/SKILL.md) picks later commits of the template with
`pnpm run feature pick <hash>...`, which also applies what they change in the features which were added.

## Built-in features

[Analytics](./analytics.md#remove), the [imprint](./imprint.md#remove) and [tracing](./tracing.md#remove) are part of
the template. Their pages describe how to remove them.

## Recipes

Instructions for what depends too much on the app. They are not tested with the template, so check the linked
documentation for changes.

- [CMS pages](./integrations/cms-pages.md): editorial pages from an external CMS, included in the build

## Files in the Docker build

The [`.dockerignore`](../.dockerignore) only lets listed files into the Docker build. When a feature adds a
file or folder to the root which the build needs, like `shared/`, add it there. Otherwise, the
build works locally, but fails or lacks the files in Docker.

## Change a feature

This is only for the template, where each feature is a folder in `features/`:

- `feature.json`: the description, and the steps which are left to do after adding it, are written by hand. The
  dependencies, with the version range the feature was tested with, the scripts and the messages are not
- `files/`: the new files, at their real paths
- `changes.patch`: the edits of files which exist without the feature. Keep them small, because each can conflict with
  changes of an app

Small changes can be made in `files/` directly. Linting, type checking and tests ignore this folder, so for others, or
when a change of the template breaks a patch, add the feature to the template first:

```bash
pnpm run feature edit search
# resolve conflicts, and run it again with --continue
# change the feature, and run the checks
pnpm run feature save search
```

`save` writes the changes to `features/search/`, and reverts them. `edit` with a new name creates a feature. Then
add its name to the matrix in [`validate.yaml`](../.github/workflows/validate.yaml).

CI also checks that each patch applies exactly, that the features can be combined, and that removing one restores the
template. CI of apps tests a feature which was added like the rest of the app.
