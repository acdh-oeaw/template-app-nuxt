import type { NuxtLinkProps } from "#app";

export interface NavigationLink {
	type: "link";
	/** Without locale prefix. Urls of other websites are marked as external. */
	href: NonNullable<NuxtLinkProps["href"]>;
	label: string;
}

export interface NavigationSeparator {
	type: "separator";
}

export interface NavigationMenu {
	type: "menu";
	label: string;
	items: Record<string, NavigationLink | NavigationSeparator>;
}

export type NavigationItems = Record<string, NavigationLink | NavigationMenu | NavigationSeparator>;
