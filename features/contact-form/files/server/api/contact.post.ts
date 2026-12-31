import {
	createError,
	defineEventHandler,
	getRequestHeader,
	isNuxtError,
	readBody,
	sendRedirect,
	useRuntimeConfig,
} from "nuxt/server";
import * as v from "valibot";

import { defaultLocale, isValidLocale } from "#/app/config/i18n.config.ts";
import { createMail, getInvalidFields, messageSchema } from "#/server/contact/message.ts";
import {
	createRateLimiter,
	getAddressKey,
	getForwardedAddress,
} from "#/server/contact/rate-limit.ts";
import { sendMail } from "#/server/contact/send-mail.ts";
import { logger } from "#/server/utils/log.ts";

type RequestEvent = Parameters<Parameters<typeof defineEventHandler>[0]>[0];

const configSchema = v.object({
	recipient: v.pipe(v.string(), v.email()),
	trustedProxyCount: v.pipe(v.string(), v.toNumber(), v.integer(), v.minValue(0)),
});

const localeSchema = v.fallback(v.object({ locale: v.string() }), { locale: defaultLocale });

const rateLimiter = createRateLimiter({ limit: 5, windowMs: 60 * 60 * 1000 });

async function sendMessage(event: RequestEvent, body: unknown): Promise<void> {
	const result = v.safeParse(messageSchema, body);

	if (!result.success) {
		throw createError({
			status: 400,
			message: "Invalid message",
			data: { fields: getInvalidFields(result.issues) },
		});
	}

	/** Bots get the same response as people, so that they don't learn to leave out the field. */
	if (result.output.website !== "") {
		return;
	}

	try {
		const { recipient, trustedProxyCount } = v.parse(configSchema, useRuntimeConfig().contactForm);

		if (trustedProxyCount > 0) {
			const address = getForwardedAddress(
				getRequestHeader(event, "x-forwarded-for") ?? null,
				trustedProxyCount,
			);

			/** The address of the connection is the one of a proxy, so all people would share one limit. */
			if (address == null) {
				throw new Error(
					"No client address in `x-forwarded-for`, check `NUXT_CONTACT_FORM_TRUSTED_PROXY_COUNT`",
				);
			}

			if (!rateLimiter.consume(getAddressKey(address))) {
				throw createError({ status: 429, message: "Too many messages" });
			}
		}

		await sendMail(createMail(result.output, recipient));
	} catch (error) {
		if (isNuxtError(error)) {
			throw error;
		}

		throw createError({ status: 502, message: "Failed to send message", cause: error });
	}
}

/** Without JavaScript, the browser submits the form itself, and needs a page as response. */
async function getStatus(event: RequestEvent, body: unknown): Promise<string> {
	try {
		await sendMessage(event, body);

		return "sent";
	} catch (error) {
		if (isNuxtError(error) && error.status === 400) {
			return "invalid";
		}

		if (isNuxtError(error) && error.status === 429) {
			return "limited";
		}

		logger.error({ err: error }, "Failed to send message");

		return "failed";
	}
}

export default defineEventHandler(async (event) => {
	const body: unknown = await readBody(event);
	const contentType = getRequestHeader(event, "content-type") ?? "";

	if (!contentType.startsWith("application/x-www-form-urlencoded")) {
		await sendMessage(event, body);

		return { status: "sent" };
	}

	const { locale } = v.parse(localeSchema, body);
	const status = await getStatus(event, body);

	return sendRedirect(
		event,
		`/${isValidLocale(locale) ? locale : defaultLocale}/contact?status=${status}`,
		303,
	);
});
