<script lang="ts" setup>
import { Collapsible } from "@ui-sdk/vue/collapsible";

const isOpen = defineModel<boolean>("open", { default: false });
</script>

<template>
	<Collapsible v-model:open="isOpen">
		<slot />
	</Collapsible>
</template>
