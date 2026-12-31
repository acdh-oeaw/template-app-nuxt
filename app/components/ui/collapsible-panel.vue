<script lang="ts" setup>
import { CollapsiblePanel } from "@ui-sdk/vue/collapsible";

import type { CollapsiblePanelSlots } from "#/app/components/ui/interfaces.ts";

defineSlots<CollapsiblePanelSlots>();
</script>

<template>
	<!-- Without javascript, nothing can open the panel, so it is always visible. -->
	<CollapsiblePanel class="noscript:block noscript:[content-visibility:visible]" hidden-until-found>
		<slot />
	</CollapsiblePanel>
</template>
