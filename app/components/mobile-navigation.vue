<script lang="ts" setup>
import { ChevronDownIcon } from "@lucide/vue";

import NavLink from "#/app/components/nav-link.vue";
import type { NavigationItems } from "#/app/types/navigation.ts";

const { items, label } = defineProps<{ items: NavigationItems; label: string }>();
</script>

<template>
	<nav :aria-label="label">
		<ul role="list">
			<li
				v-for="(item, key) of items"
				:key="key"
				:role="item.type === 'separator' ? 'presentation' : undefined"
			>
				<NavLink
					v-if="item.type === 'link'"
					class="block py-2 pointer-coarse:py-3"
					:href="item.href"
				>
					{{ item.label }}
				</NavLink>

				<details v-else-if="item.type === 'menu'" class="group">
					<summary
						class="flex items-center justify-between py-2 underline-offset-4 select-none group-has-aria-current-page:text-neutral-950 group-has-aria-current-page:underline hover:text-neutral-950 dark:group-has-aria-current-page:text-white dark:hover:text-white pointer-coarse:py-3 [&::-webkit-details-marker]:hidden"
					>
						{{ item.label }}
						<ChevronDownIcon
							aria-hidden="true"
							class="size-4 shrink-0 transition group-open:rotate-180"
						/>
					</summary>
					<ul class="ps-4" role="list">
						<li
							v-for="(child, childKey) of item.items"
							:key="childKey"
							:role="child.type === 'separator' ? 'presentation' : undefined"
						>
							<NavLink
								v-if="child.type === 'link'"
								class="block py-2 pointer-coarse:py-3"
								:href="child.href"
							>
								{{ child.label }}
							</NavLink>
							<div v-else class="my-1 border-t border-neutral-200 dark:border-neutral-700" />
						</li>
					</ul>
				</details>

				<div v-else class="my-1 border-t border-neutral-200 dark:border-neutral-700" />
			</li>
		</ul>
	</nav>
</template>
