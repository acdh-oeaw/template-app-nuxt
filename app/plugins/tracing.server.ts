import { defineNuxtPlugin, useRequestEvent, useRouter } from "#app";

/** Traces name requests after the route of the page, because Nitro uses one route for all pages. */
export default defineNuxtPlugin((nuxtApp) => {
	const event = useRequestEvent();
	const router = useRouter();

	nuxtApp.hook("app:created", () => {
		const route = router.currentRoute.value.matched.at(-1)?.path;

		if (event != null && route != null) {
			event.context.pageRoute = route;
		}
	});
});
