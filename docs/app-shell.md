# App shell

The [default layout](../app/layouts/default.vue) renders the skip link, the header and the footer around each
page, and sets the default metadata. Pages render their own `<MainContent>`, which is the target of the skip
link. For pages which need a different shell, add another
[layout](https://nuxt.com/docs/4.x/directory-structure/app/layouts).

The header shows the logo and `DefaultLayout.meta.title` from the messages. The logo has a version for
[light](../public/assets/images/logo-light.svg) and for [dark](../public/assets/images/logo-dark.svg) mode. The
copyright notice in the footer is `AppFooter.copyright`.

## Navigation

`links` in the [header](../app/components/app-header.vue) has the entries of the main navigation, which are of these
[types](../app/types/navigation.ts):

- `link`: a page of the app, without the locale, like `{ path: "/imprint" }`, or the url of another website, which gets an
  icon and a text for screen readers
- `menu`: a dropdown with links and separators
- `separator`: a line between entries

The menu "Info" is an example. When you remove it, also change the
[tests](../e2e/tests/app/navigation.test.ts), which use it.

On screens below the `lg` breakpoint, a button opens the [navigation](../app/components/mobile-navigation.vue) below the
header, where menus are expanded in place. It is not modal, because it moves the page down and does not cover it. Without
JavaScript, this navigation is always visible, also on large screens, because dropdowns need JavaScript.

## UI components

Components in [`app/components/ui/`](../app/components/ui/) are separate from the app, so that their implementation can be
replaced:

- [`interfaces.ts`](../app/components/ui/interfaces.ts) defines the props, events, slots and behavior of components which need
  JavaScript. It does not depend on a library.
- The components implement the interfaces, currently with [UI SDK](https://ui-sdk.dev/docs/vue), whose components have no
  styles. Its documentation is also in `node_modules/@ui-sdk/vue/docs/`. It is in beta, so its version is pinned.
- The app only uses the components, and decides what they show and when they are open. They don't know about routes or
  translations, and get links and text as slots and props.

The linter checks that only this folder imports the library, and that it does not import the app. To use another library,
implement the same interfaces with it. The [tests of the navigation](../e2e/tests/app/navigation.test.ts) find elements by
role, and check the behavior, so they should pass without changes.

## Errors

Unknown urls, and errors which a page throws, render [`error.vue`](../app/error.vue) in the layout, with the
status of the error. Except for a 404, it has a button which reloads the page. When a page does not find its
record, throw a 404. Without `fatal`, Nuxt does not show the error page when navigating in the browser:

```ts
import { createError } from "#app";

throw createError({ status: 404, statusText: "Not found", fatal: true });
```

Wrap parts of a page which may fail on their own in
[`<ErrorBoundary>`](../app/components/error-boundary.vue), which shows the error in their place. Don't wrap whole
pages, because errors which it catches on the server don't change the status of the response, which is then 200.

## Add a page

1. Add the page to `app/pages/`, like [`index.vue`](../app/pages/index.vue). Render its content in
   `<MainContent>`, with a `<PageTitle>`, and set its [metadata](#metadata).
2. Add its text to every locale in [`i18n/messages/`](../i18n/messages/).
3. Link to it in the [header](../app/components/app-header.vue) or the
   [footer](../app/components/app-footer.vue).
4. Add it to [`pages.ts`](../e2e/lib/pages.ts), which the tests of the [sitemap](#sitemap) and accessibility use.

## Metadata

Set the title of a page, and optionally its description, with
[`usePageMetadata()`](../app/composables/use-page-metadata.ts). The defaults are in `DefaultLayout.meta` in the
messages. The layout adds the canonical url, links to the page in other languages, Open Graph tags, and JSON-LD
metadata of the website.

The [Open Graph image](../server/routes/[locale]/opengraph-image.png.get.ts) is generated for each locale from
the light logo, and the default title and description. Its size is in
[`opengraph-image.config.ts`](../app/config/opengraph-image.config.ts), because the metadata includes it.

## Sitemap

The sitemap includes all pages without route parameters. To add dynamic pages, return their paths in
`dynamicSitemapPaths` in the [Nuxt config](../nuxt.config.ts), for every locale, like `/en/projects/example` and
`/de/projekte/beispiel`. The function can be async. It runs during the build, so the data it needs must be
available there.

## Color scheme

The [switcher](../app/components/color-scheme-switcher.vue) in the footer offers the color scheme of the system,
light and dark. `@nuxtjs/color-mode` stores the choice in the browser, and sets `data-color-scheme` on
`<html>`, which the `dark:` variant in [`index.css`](../app/styles/index.css) uses. The server does not know the
choice, so the switcher is only rendered in the browser.

## Touch targets

Links and controls outside of text are at least 24 by 24 pixels, which the
[accessibility tests](./testing.md#accessibility-tests) check. On touchscreens, the `touch-target` utility in
[`index.css`](../app/styles/index.css) extends their tap area to 44 pixels. Leave enough space between them with
`pointer-coarse:`, so that the areas don't overlap.

## Accessibility statement

The [accessibility page](../app/pages/accessibility.vue) says how accessible the app is, and where to report
barriers. The template only claims what its tests check, and names WCAG 2.1 AA with partial compliance. The text is `AccessibilityPage` in the messages, and the address for reports and the date of the
last review are in [`accessibility-statement.config.ts`](../app/config/accessibility-statement.config.ts).

Before launching, and after larger changes, compare the statement with the app, add known barriers to
the limitations, and set the date. Axe does not find everything, so also check in the browser that:

- every page can be used with only a keyboard, and the focus is always visible
- pages can be read without scrolling sideways at a width of 320 pixels
- no text is cut off when the text size is doubled, or when the spacing of lines, letters and words is increased
- titles, headings, and the names of links, buttons, images and fields describe what they are for

When you did, or the app was audited or tested with a screen reader, say so in the statement.

## Social media links

[`social-media.config.ts`](../app/config/social-media.config.ts) has two kinds of profiles, which are linked in
the footer next to the name of the profile's owner, and added to the JSON-LD metadata as `sameAs`:

- `project`, for profiles of the project itself. It is empty in the template.
- `publisher`, for profiles of the publisher, whose name is `DefaultLayout.meta.publisher` in the messages.

A link to an RSS feed has the kind `rss`, and is not added to the metadata. For a feed of the app, set its path without the
locale, like `/rss.xml`.

Labels are in the messages as well. Icons are from the installed
[Lucide](https://icon-sets.iconify.design/lucide/) and
[Simple Icons](https://icon-sets.iconify.design/simple-icons/) collections.
