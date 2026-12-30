<script lang="ts" setup>
defineProps<{
	segments: Array<{ isMatch: boolean; text: string }>;
}>();
</script>

<template>
	<template v-for="({ isMatch, text }, index) of segments" :key="index">
		<mark v-if="isMatch">{{ text }}</mark>
		<template v-else>{{ text }}</template>
	</template>
</template>
