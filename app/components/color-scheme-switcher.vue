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
		class="-mx-2 flex pointer-coarse:-mx-3.5"
		role="radiogroup"
	>
		<!-- On touchscreens, padding increases the size to 44px, because the options are next to each other. -->
		<label
			v-for="(icon, colorScheme) of colorSchemes"
			:key="colorScheme"
			class="group relative rounded-sm p-2 outline-offset-2 outline-neutral-950 hover:text-neutral-950 has-checked:text-neutral-950 has-focus-visible:outline-2 dark:outline-white dark:hover:text-white dark:has-checked:text-white pointer-coarse:p-3.5"
			:title="t(`ColorSchemeSwitcher.color-schemes.${colorScheme}`)"
		>
			<input
				:checked="colorMode.preference === colorScheme"
				class="sr-only"
				:name="id"
				type="radio"
				:value="colorScheme"
				@change="colorMode.preference = colorScheme"
			/>
			<!-- The border is also visible with forced colors. -->
			<span
				class="relative block group-has-checked:after:absolute group-has-checked:after:inset-x-0 group-has-checked:after:-bottom-1.5 group-has-checked:after:border-b"
			>
				<component :is="icon" aria-hidden="true" class="block size-4" />
			</span>
			<span class="sr-only">{{ t(`ColorSchemeSwitcher.color-schemes.${colorScheme}`) }}</span>
		</label>
	</div>
</template>
