import { includes } from "@acdh-oeaw/lib";
import type { LocaleObject } from "@nuxtjs/i18n";

import type en from "#/i18n/messages/en.json";

/** Names are in the language itself, and not translated. */
export const files = [
	{ code: "de", language: "de", name: "Deutsch", file: "de.json" },
	{ code: "en", language: "en", name: "English", file: "en.json" },
] as const satisfies Array<LocaleObject>;

export type Locale = (typeof files)[number]["code"];
export const locales = files.map(({ code }) => code);
export const defaultLocale: Locale = "en";

export type Messages = typeof en;

export interface Schema {
	message: Messages;
}

export function isValidLocale(value: string): value is Locale {
	return includes(locales, value);
}
