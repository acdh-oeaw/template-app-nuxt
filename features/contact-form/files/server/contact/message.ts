import type { SendMailOptions } from "nodemailer";
import * as v from "valibot";

export const messageSchema = v.object({
	/** Without line breaks, because it is used in the subject. */
	name: v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(200), v.regex(/^\P{Cc}*$/u)),
	email: v.pipe(v.string(), v.trim(), v.maxLength(254), v.email()),
	message: v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(5000)),
	/** People don't see this field, so only bots fill it in. */
	website: v.optional(v.string(), ""),
});

export type Message = v.InferOutput<typeof messageSchema>;

/** Returns the names of the invalid fields. */
export function getInvalidFields(issues: Array<v.InferIssue<typeof messageSchema>>): Array<string> {
	return Array.from(new Set(issues.map((issue) => v.getDotPath(issue) ?? ""))).filter(Boolean);
}

export function createMail(message: Message, recipient: string) {
	const { email, message: text, name } = message;

	return {
		to: recipient,
		/** Not the sender, because the mail server may only send from addresses of its own domain. */
		replyTo: { name, address: email },
		subject: `Contact form: ${name}`,
		text: `${name} <${email}> wrote:\n\n${text}`,
	} satisfies SendMailOptions;
}
