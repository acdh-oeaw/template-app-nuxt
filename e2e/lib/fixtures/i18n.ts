import type { Page } from "@playwright/test";
import { createI18n as _createI18n, type I18n as _I18n } from "vue-i18n";

import { defaultLocale, type Locale, type Messages } from "#/app/config/i18n.config.ts";

// oxlint-disable-next-line typescript/ban-types, typescript/no-empty-object-type -- matches the defaults of `vue-i18n`.
export type I18n = _I18n<Record<Locale, Messages>, {}, {}, Locale, false>["global"];

export async function createI18n(_page: Page, locale = defaultLocale): Promise<I18n> {
	const { default: messages } = (await import(`#/i18n/messages/${locale}.json`, {
		with: { type: "json" },
	})) as { default: Messages };

	// @ts-expect-error -- Only messages for single locale provided.
	// oxlint-disable-next-line typescript/no-deprecated -- required until vue-i18n v12.
	return _createI18n({ legacy: false, locale, messages: { [locale]: messages } }).global;
}

export type WithI18n<T> = T & { i18n: I18n };
