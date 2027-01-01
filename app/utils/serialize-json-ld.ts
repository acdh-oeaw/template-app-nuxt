import type { Thing, WithContext } from "schema-dts";

/**
 * Escapes `<`, so that strings cannot close the `<script>` element. Not with html entities, which
 * are not decoded in scripts.
 */
export function serializeJsonLd(data: WithContext<Thing>): string {
	return JSON.stringify(data).replaceAll("<", String.raw`\u003c`);
}
