import type { Locale } from "#/app/config/i18n.config.ts";

/** Formats a date without a time, like `2026-12-01`, which is the same day in all time zones. */
export function formatDate(date: string, locale: Locale): string {
	return new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(
		new Date(date),
	);
}
