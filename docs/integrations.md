# Integrations

Recipes for features which only some apps need. They are not part of the template, and not tested with it, so
check the linked documentation for changes.

- [CMS pages](./integrations/cms-pages.md): editorial pages from a CMS, included in the build
- [Nuxt Studio](./integrations/nuxt-studio.md): editorial pages in the repository, edited in the browser
- [OpenAPI with Vue Query](./integrations/openapi.md): generated client for an API
- [Typesense](./integrations/typesense.md): search
- [Vitest](./integrations/vitest.md): tests of components and composables

Agents can add and remove them with the
[`template-features` skill](../.agents/skills/template-features/SKILL.md).

## Files in the Docker build

The [`.dockerignore`](../.dockerignore) only lets listed files into the Docker build. When an integration adds a
file or folder to the root which the build needs, like `content/` or `shared/`, add it there. Otherwise, the
build works locally, but fails or lacks the files in Docker.
