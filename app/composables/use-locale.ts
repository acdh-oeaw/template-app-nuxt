import { useI18n } from "vue-i18n";

import type { Locale, Schema } from "@/config/i18n.config.ts";

export function useLocale() {
	const { locale } = useI18n<Schema, Locale>();

	return locale;
}
