import {
	dehydrate,
	type DehydratedState,
	hydrate,
	QueryClient,
	VueQueryPlugin,
} from "@tanstack/vue-query";

import { defineNuxtPlugin, useState } from "#app";

export default defineNuxtPlugin((nuxtApp) => {
	/** Created for each request, because a shared cache would show the data of one user to others. */
	const queryClient = new QueryClient({
		defaultOptions: {
			queries: {
				/** Otherwise, the browser would request data again which was just rendered on the server. */
				staleTime: 60_000,
			},
		},
	});
	const state = useState<DehydratedState | null>("vue-query", () => null);

	nuxtApp.vueApp.use(VueQueryPlugin, { queryClient });

	if (import.meta.server) {
		nuxtApp.hook("app:rendered", () => {
			/** Only includes successful queries. The browser repeats the others. */
			state.value = dehydrate(queryClient);
			queryClient.clear();
		});
	} else if (state.value != null) {
		hydrate(queryClient, state.value);
	}
});
