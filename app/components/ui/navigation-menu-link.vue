<script lang="ts" setup>
import { NavigationMenuLink } from "@ui-sdk/vue/navigation-menu";
</script>

<template>
	<!-- The slot renders the link, and must bind the attributes to it, which close the dropdown. -->
	<NavigationMenuLink>
		<template #render="{ props: attributes }">
			<slot :attributes="attributes" />
		</template>
	</NavigationMenuLink>
</template>
