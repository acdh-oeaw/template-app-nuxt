import { queryOptions, useQuery } from "@tanstack/vue-query";
import { computed, defineComponent, h, onServerPrefetch } from "vue";

import MainContent from "#/app/components/main-content.vue";
import { useRoute } from "#app";

/** Only exists in the build for the end-to-end tests, see `nuxt.config.ts`. */
// oxlint-disable-next-line import/no-default-export -- required by nuxt.
export default defineComponent({
	setup() {
		const route = useRoute();
		const id = computed(() => (route.params as Record<string, string>).id);
		const { data, error, refetch, suspense } = useQuery(
			queryOptions({
				queryKey: ["e2e", id],
				/** Different each time, so the tests can tell whether it was called again. */
				queryFn() {
					if (id.value === "server-error" && import.meta.server) {
						throw new Error("Failed on the server");
					}
					return { value: crypto.randomUUID(), date: new Date(0) };
				},
			}),
		);

		onServerPrefetch(async () => {
			await suspense();
		});

		return () =>
			h(MainContent, () => [
				h("output", data.value?.value),
				h("p", data.value?.date.toISOString()),
				error.value == null ? null : h("p", { role: "alert" }, "error"),
				h("button", { type: "button", onClick: () => refetch() }, "Refresh"),
			]);
	},
});
