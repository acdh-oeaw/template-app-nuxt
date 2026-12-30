import { createTransport, type SendMailOptions } from "nodemailer";
import { useRuntimeConfig } from "nuxt/server";
import * as v from "valibot";

const configSchema = v.object({
	from: v.pipe(v.string(), v.email()),
	smtpHost: v.pipe(v.string(), v.nonEmpty()),
	smtpPassword: v.string(),
	smtpPort: v.pipe(v.string(), v.toNumber(), v.integer(), v.minValue(1), v.maxValue(65_535)),
	smtpUsername: v.string(),
});

const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);

export async function sendMail(mail: Omit<SendMailOptions, "from">): Promise<void> {
	const { from, smtpHost, smtpPassword, smtpPort, smtpUsername } = v.parse(
		configSchema,
		useRuntimeConfig().email,
	);
	const secure = smtpPort === 465;

	const transport = createTransport({
		host: smtpHost,
		port: smtpPort,
		secure,
		/** Never send messages or the password unencrypted, except to a local server. */
		requireTLS: !secure && !localHosts.has(smtpHost),
		...(smtpUsername === "" ? {} : { auth: { user: smtpUsername, pass: smtpPassword } }),
		/** The defaults are minutes, which is longer than people wait for a form. */
		connectionTimeout: 10_000,
		greetingTimeout: 10_000,
		socketTimeout: 20_000,
		/** Mails have user input, which must not be able to attach files. */
		disableFileAccess: true,
		disableUrlAccess: true,
	});

	await transport.sendMail({ ...mail, from });
}
