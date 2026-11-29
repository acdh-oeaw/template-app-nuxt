import { join } from "node:path";

import { addTemplate, defineNuxtModule } from "@nuxt/kit";
import type { NuxtPage } from "nuxt/schema";

import { files, locales } from "../app/config/i18n.config.ts";

interface Options {
	baseUrl: string;
	bots: "disabled" | "enabled";
	dynamicSitemapPaths: () => string[] | Promise<string[]>;
}

function collectPaths(pages: NuxtPage[], parent = ""): string[] {
	return pages.flatMap((page) => {
		const path = page.path.startsWith("/") ? page.path : `${parent}/${page.path}`;
		const concrete = !page.redirect && !path.includes(":") && path !== "/";
		const normalized = path.replace(/\/$/, "");
		return [...(concrete ? [normalized] : []), ...collectPaths(page.children ?? [], normalized)];
	});
}

export default function siteMetadata({ baseUrl, bots, dynamicSitemapPaths }: Options) {
	return defineNuxtModule({
		setup(_, nuxt) {
			const site = { baseUrl, bots };
			nuxt.options.appConfig.site = site;

			let resolvedPages: NuxtPage[] = [];
			nuxt.hook("pages:resolved", (pages) => {
				resolvedPages = pages;
			});

			const metadata = addTemplate({
				filename: "site-metadata.ts",
				write: true,
				async getContents() {
					const origin = new URL(baseUrl).origin;
					const paths = [
						...new Set([...collectPaths(resolvedPages), ...(await dynamicSitemapPaths())]),
					].sort();
					for (const path of paths) {
						const url = new URL(path, baseUrl);
						if (
							!path.startsWith("/") ||
							path.startsWith("//") ||
							path.includes(":") ||
							url.origin !== origin ||
							url.pathname !== path ||
							url.search ||
							url.hash
						) {
							throw new Error(`Expected a concrete sitemap pathname, got ${path}`);
						}
					}
					return `export default { ...${JSON.stringify(site)}, paths: ${JSON.stringify(paths)} as string[] };`;
				},
			});

			const translations = addTemplate({
				filename: "site-translations.ts",
				write: true,
				getContents() {
					const imports = files.map(({ file }, index) => {
						const path = join(nuxt.options.rootDir, "i18n", "messages", file);
						return `import messages${index} from ${JSON.stringify(path)};`;
					});
					const entries = files.map(
						({ code }, index) => `${JSON.stringify(code)}: messages${index}`,
					);
					return [...imports, `export default { ${entries.join(", ")} };`].join("\n");
				},
			});

			nuxt.options.alias["#site-metadata"] = metadata.dst;
			nuxt.options.alias["#site-translations"] = translations.dst;

			nuxt.hook("nitro:config", (config) => {
				if (config.static) {
					config.prerender ??= {};
					config.prerender.routes ??= [];
					config.prerender.routes.push(...locales.map((locale) => `/api/imprint/${locale}`));
				}
			});
		},
	});
}
