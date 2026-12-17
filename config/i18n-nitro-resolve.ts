import { defineNuxtModule } from "@nuxt/kit";
import type { Plugin } from "vite";

const virtualPrefix = "#nuxt-i18n/";

/**
 * `@nuxtjs/i18n` resolves its `#nuxt-i18n/*` virtual modules for the server build with a plugin
 * added to `nitro.rollupConfig.plugins`. Since nuxt 5, those run after vite's own resolution, which
 * rejects `#` specifiers not listed in `package.json#imports`. Run the i18n resolver first.
 *
 * Remove once `@nuxtjs/i18n` registers the resolver as a vite plugin for the nitro environment.
 *
 * @see {@link https://nuxt.com/docs/5.x/getting-started/upgrade}
 */
export default defineNuxtModule({
	setup(_options, nuxt) {
		let rollupPlugins: Array<unknown> = [];

		nuxt.hook("nitro:config", (config) => {
			rollupPlugins = (config.rollupConfig ??= {}).plugins as Array<unknown>;
		});

		function findI18nResourcePlugin() {
			return [rollupPlugins].flat(Infinity).find((plugin): plugin is Plugin => {
				return (plugin as Plugin | null)?.name === "nuxtjs:i18n-resource";
			});
		}

		const plugin: Plugin = {
			name: "i18n-nitro-resolve",
			enforce: "pre",
			applyToEnvironment(environment) {
				return environment.name === "nitro";
			},
			resolveId(id, importer, options) {
				if (!id.startsWith(virtualPrefix)) return;
				const hook = findI18nResourcePlugin()?.resolveId;
				const resolveId = typeof hook === "function" ? hook : hook?.handler;
				return resolveId?.call(this, id, importer, options);
			},
		};

		nuxt.options.vite.plugins ??= [];
		nuxt.options.vite.plugins.push(plugin);
	},
});
