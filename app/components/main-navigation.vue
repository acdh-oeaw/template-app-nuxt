<script lang="ts" setup>
import NavLink from "#/app/components/nav-link.vue";
import NavigationMenuDropdown from "#/app/components/ui/navigation-menu-dropdown.vue";
import NavigationMenuItem from "#/app/components/ui/navigation-menu-item.vue";
import NavigationMenuLink from "#/app/components/ui/navigation-menu-link.vue";
import NavigationMenu from "#/app/components/ui/navigation-menu.vue";
import type { NavigationItems } from "#/app/types/navigation.ts";

const { items, label } = defineProps<{ items: NavigationItems; label: string }>();
</script>

<template>
	<NavigationMenu :label="label">
		<template v-for="(item, key) of items" :key="key">
			<NavigationMenuItem v-if="item.type === 'link'">
				<NavigationMenuLink v-slot="{ attributes }">
					<NavLink
						v-bind="attributes"
						class="touch-target -my-1 inline-block py-1"
						:href="item.href"
					>
						{{ item.label }}
					</NavLink>
				</NavigationMenuLink>
			</NavigationMenuItem>

			<NavigationMenuDropdown v-else-if="item.type === 'menu'" :label="item.label">
				<template v-for="(child, childKey) of item.items" :key="childKey">
					<li v-if="child.type === 'link'">
						<NavigationMenuLink v-slot="{ attributes }">
							<NavLink
								v-bind="attributes"
								class="block px-4 py-2 -outline-offset-2! pointer-coarse:py-3"
								:href="child.href"
							>
								{{ child.label }}
							</NavLink>
						</NavigationMenuLink>
					</li>
					<li
						v-else
						class="my-1 border-t border-neutral-200 dark:border-neutral-700"
						role="presentation"
					/>
				</template>
			</NavigationMenuDropdown>

			<li
				v-else
				class="h-5 border-s border-neutral-200 dark:border-neutral-700"
				role="presentation"
			/>
		</template>
	</NavigationMenu>
</template>
