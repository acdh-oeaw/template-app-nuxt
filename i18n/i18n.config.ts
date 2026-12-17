import { defaultLocale } from "#/app/config/i18n.config.ts";
import { defineI18nConfig } from "#imports";

export default defineI18nConfig(() => {
	return {
		fallbackLocale: defaultLocale,
		legacy: false,
	};
});
