import { createI18n } from "vue-i18n";

import { defaultLocale, type Locale } from "#/app/config/i18n.config.ts";
import messages from "#site-translations";

export function createServerI18n(locale: Locale) {
	return createI18n({ legacy: false, locale, fallbackLocale: defaultLocale, messages }).global;
}
