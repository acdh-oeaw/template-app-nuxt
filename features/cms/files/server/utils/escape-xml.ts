const entities: Record<string, string> = {
	'"': "&quot;",
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
};

/** For text and attributes in double quotes. */
export function escapeXml(value: string): string {
	return value
		/** Most control characters are not allowed in xml, not even escaped, but can be in pasted text. */
		.replaceAll(/(?![\t\n\r])\p{Cc}/gu, "")
		.replaceAll(/["&<>]/g, (character) => entities[character]!);
}
