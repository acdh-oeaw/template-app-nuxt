<script lang="ts" setup>
import { computed, nextTick, ref, useId, useTemplateRef } from "vue";

import { useLocale } from "#/app/composables/use-locale.ts";
import { useTranslations } from "#/app/composables/use-translations.ts";
import { useRoute } from "#app";

const t = useTranslations();
const locale = useLocale();
const route = useRoute();
const id = useId();
const form = useTemplateRef("form");

const statuses = ["sent", "invalid", "limited", "failed"] as const;
type Status = (typeof statuses)[number];

/** Without JavaScript, the api route redirects to the page with the status. */
const status = ref<Status | undefined>(statuses.find((status) => status === route.query.status));
const isPending = ref(false);
const invalidFields = ref<Array<string>>([]);

const fields = computed(() => [
	{
		name: "name",
		label: t("ContactPage.name"),
		error: t("ContactPage.errors.name"),
		attributes: { autocomplete: "name", maxlength: 200, type: "text" },
	},
	{
		name: "email",
		label: t("ContactPage.email"),
		error: t("ContactPage.errors.email"),
		attributes: { autocomplete: "email", maxlength: 254, type: "email" },
	},
	{
		name: "message",
		label: t("ContactPage.message"),
		error: t("ContactPage.errors.message"),
		attributes: { class: "min-h-48", maxlength: 5000 },
	},
]);

async function send(body: FormData): Promise<Status> {
	const response = await fetch("/api/contact", {
		method: "POST",
		headers: { accept: "application/json", "content-type": "application/json" },
		body: JSON.stringify(Object.fromEntries(body)),
	});

	if (response.status === 400) {
		const { data } = (await response.json()) as { data?: { fields?: Array<string> } };
		invalidFields.value = data?.fields ?? [];

		return "invalid";
	}

	if (response.status === 429) {
		return "limited";
	}

	return response.ok ? "sent" : "failed";
}

async function onSubmit() {
	if (form.value == null || isPending.value) {
		return;
	}

	isPending.value = true;
	/** Screen readers only announce a message again when it changes. */
	status.value = undefined;
	invalidFields.value = [];

	try {
		status.value = await send(new FormData(form.value));
	} catch {
		/** The network is not available. */
		status.value = "failed";
	} finally {
		isPending.value = false;
	}

	if (status.value === "sent") {
		form.value.reset();
	} else if (status.value === "invalid") {
		await nextTick();
		form.value.querySelector<HTMLElement>("[aria-invalid]")?.focus();
	}
}
</script>

<template>
	<!-- Also works before hydration, because the browser then submits the form. -->
	<form
		ref="form"
		action="/api/contact"
		class="grid max-w-prose gap-y-6"
		method="post"
		@submit.prevent="onSubmit"
	>
		<p>{{ t("ContactPage.required") }}</p>

		<div v-for="field of fields" :key="field.name" class="grid gap-1">
			<label :for="`${id}-${field.name}`">{{ field.label }}</label>
			<component
				:is="field.name === 'message' ? 'textarea' : 'input'"
				:id="`${id}-${field.name}`"
				:aria-describedby="
					invalidFields.includes(field.name) ? `${id}-${field.name}-error` : undefined
				"
				:aria-invalid="invalidFields.includes(field.name) ? true : undefined"
				class="rounded-sm border border-neutral-500 bg-transparent px-3 py-1.5 aria-invalid:border-red-700 dark:aria-invalid:border-red-400"
				:name="field.name"
				required
				v-bind="field.attributes"
			/>
			<p
				v-if="invalidFields.includes(field.name)"
				:id="`${id}-${field.name}-error`"
				class="text-sm text-red-700 dark:text-red-400"
			>
				{{ field.error }}
			</p>
		</div>

		<!-- Hidden from people, also with a screen reader, but filled in by simple bots. -->
		<div hidden>
			<label>
				Website
				<input autocomplete="off" name="website" tabindex="-1" type="text" />
			</label>
		</div>
		<input name="locale" type="hidden" :value="locale" />

		<div class="flex flex-wrap items-center gap-4">
			<button
				:aria-disabled="isPending"
				class="rounded-sm border border-neutral-500 px-3 py-1.5 aria-disabled:opacity-60"
				type="submit"
			>
				{{ t("ContactPage.send") }}
			</button>
			<p role="status">{{ status != null ? t(`ContactPage.status.${status}`) : "" }}</p>
		</div>
	</form>
</template>
