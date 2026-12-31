<script lang="ts" setup>
import { NavigationMenuLink } from "@ui-sdk/vue/navigation-menu";

import type { NavigationMenuLinkSlots } from "#/app/components/ui/interfaces.ts";

defineSlots<NavigationMenuLinkSlots>();
</script>

<template>
	<NavigationMenuLink>
		<template #render="{ props: attributes }">
			<slot :attributes="attributes" />
		</template>
	</NavigationMenuLink>
</template>
