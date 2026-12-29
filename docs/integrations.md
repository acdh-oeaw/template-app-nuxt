# Optional features

Some features are only needed by some apps, so they are not in the template. There are two kinds. Agents can add
and remove both with the [`template-features` skill](../.agents/skills/template-features/SKILL.md).

## Patches

These are complete, with tests and a page in the documentation, which also says how to remove them. CI of the
template runs all checks and end-to-end tests with each one:

- `contact-form`: contact page, which sends messages by email, with spam protection
- `search`: search page with [Typesense](https://typesense.org), and a script to index documents
- `vue-query`: [Vue Query](https://tanstack.com/query/latest/docs/framework/vue/overview) with server rendering, to
  cache, paginate and refresh data

To add one, commit your changes, and run:

```bash
pnpm run feature apply search
```

This changes the code, installs the dependencies, adds the messages, and prints what is left to do. When the app
has changed the same code, it merges like git. Resolve the conflicts, add the files with `git add`, and run the
command again with `--continue`.

## Built-in features

[Analytics](./analytics.md#remove), the [imprint](./imprint.md#remove) and [tracing](./tracing.md#remove) are part of
the template. Their pages describe how to remove them.

## Recipes

Instructions for what depends too much on the app. They are not tested with the template, so check the linked
documentation for changes.

- [CMS pages](./integrations/cms-pages.md): editorial pages from a CMS, included in the build
- [OpenAPI](./integrations/openapi.md): generated client for an API, with Vue Query

## Files in the Docker build

The [`.dockerignore`](../.dockerignore) only lets listed files into the Docker build. When a feature adds a
file or folder to the root which the build needs, like `shared/`, add it there. Otherwise, the
build works locally, but fails or lacks the files in Docker.

## Change a patch

This is only for the template. Each folder in [`features/`](../features/) has a `changes.patch`, and a
`feature.json` with what changes too often for a patch: dependencies, scripts and messages. When a change of the
template breaks a patch, or to change the feature:

```bash
pnpm run feature edit search
# resolve conflicts, and run it again with --continue
# change the feature, and run the checks
pnpm run feature save search
```

`save` writes both files, except for the description and the steps in `feature.json`, and reverts the changes.
For a new feature, first commit a `feature.json` with empty fields, and add its name to the matrix in
[`validate.yaml`](../.github/workflows/validate.yaml). CI of apps ignores the patches, and tests a feature which was
added like the rest of the app.
