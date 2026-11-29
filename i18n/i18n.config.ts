import { defaultLocale } from "@/config/i18n.config";
import { defineI18nConfig } from "#imports";

export default defineI18nConfig(() => {
	return {
		fallbackLocale: defaultLocale,
		legacy: false,
	};
});
