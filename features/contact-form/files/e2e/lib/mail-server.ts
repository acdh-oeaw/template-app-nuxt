import { SMTPServer } from "smtp-server";

/** With headers, as they were sent. */
export const mails: Array<string> = [];

/** Keeps the mails which the app sends, so tests never send real ones. */
export const mailServer = new SMTPServer({
	/** It has no certificate, and needs no credentials. */
	disabledCommands: ["AUTH", "STARTTLS"],
	onData(stream, _session, callback) {
		const chunks: Array<Buffer> = [];
		stream.on("data", (chunk: Buffer) => {
			chunks.push(chunk);
		});
		stream.on("end", () => {
			mails.push(Buffer.concat(chunks).toString());
			callback();
		});
	},
});
