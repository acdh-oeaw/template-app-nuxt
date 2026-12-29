<script lang="ts" setup>
import { MonitorIcon, MoonIcon, SunIcon } from "@lucide/vue";
import { useId } from "vue";

import { useTranslations } from "#/app/composables/use-translations.ts";
import { useColorMode } from "#imports";

const t = useTranslations();

const colorMode = useColorMode();

const id = useId();

const colorSchemes = { system: MonitorIcon, light: SunIcon, dark: MoonIcon } as const;
</script>

<template>
	<div
		:aria-label="t('ColorSchemeSwitcher.label')"
		class="flex gap-0.5 rounded-full bg-neutral-950/5 p-0.75 dark:bg-white/10"
		role="radiogroup"
	>
		<!-- Forced colors remove rings and replace backgrounds, except for system colors. -->
		<label
			v-for="(icon, colorScheme) of colorSchemes"
			:key="colorScheme"
			class="relative rounded-full p-1.5 outline-offset-2 outline-neutral-950 has-checked:bg-white has-checked:ring has-checked:ring-neutral-500 has-focus-visible:outline-2 dark:outline-white dark:has-checked:bg-neutral-700 dark:has-checked:ring-neutral-400 forced-colors:has-checked:bg-[SelectedItem] forced-colors:has-checked:text-[SelectedItemText]"
			:title="t(`ColorSchemeSwitcher.color-schemes.${colorScheme}`)"
		>
			<!-- The stored color scheme is only known in the browser, so nothing is selected before. -->
			<input
				:checked="!colorMode.unknown && colorMode.preference === colorScheme"
				class="sr-only"
				:disabled="colorMode.unknown"
				:name="id"
				type="radio"
				:value="colorScheme"
				@change="colorMode.preference = colorScheme"
			/>
			<component :is="icon" aria-hidden="true" class="size-4" />
			<span class="sr-only">{{ t(`ColorSchemeSwitcher.color-schemes.${colorScheme}`) }}</span>
		</label>
	</div>
</template>
