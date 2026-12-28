import { definePlugin } from "nitro";

/** Nuxt has no option to turn off this header. */
export default definePlugin((nitroApp) => {
	nitroApp.hooks.hook("response", (response) => {
		response.headers.delete("x-powered-by");
	});
});
