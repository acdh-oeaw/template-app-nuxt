<script lang="ts" setup>
import { useId } from "vue";

import { useTranslations } from "#/app/composables/use-translations.ts";
import { useColorMode } from "#imports";

const t = useTranslations();

const colorMode = useColorMode();

const id = useId();

const colorSchemes = ["system", "light", "dark"] as const;
</script>

<template>
	<div :aria-labelledby="id" class="flex flex-wrap items-center gap-x-3" role="radiogroup">
		<span :id="id">{{ t("ColorSchemeSwitcher.label") }}</span>
		<label
			v-for="colorScheme of colorSchemes"
			:key="colorScheme"
			class="relative underline-offset-4 outline-offset-2 outline-neutral-950 has-checked:underline has-focus-visible:outline-2 dark:outline-white"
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
			{{ t(`ColorSchemeSwitcher.color-schemes.${colorScheme}`) }}
		</label>
	</div>
</template>
