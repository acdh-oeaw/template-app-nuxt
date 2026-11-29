import { createI18n } from "vue-i18n";

import messages from "#site-translations";
import { defaultLocale, type Locale } from "@/config/i18n.config";

export function createServerI18n(locale: Locale) {
	return createI18n({ legacy: false, locale, fallbackLocale: defaultLocale, messages }).global;
}
