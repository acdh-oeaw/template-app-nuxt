import type { Messages } from "#/scripts/features/feature.ts";

function sort(messages: Messages): Messages {
	return Object.fromEntries(Object.entries(messages).toSorted(([a], [b]) => (a < b ? -1 : 1)));
}

/** Keeps existing messages, because the app can have changed them. Messages are sorted by key. */
export function addMessages(existing: Messages, added: Messages): Messages {
	const merged: Messages = { ...existing };

	for (const [key, value] of Object.entries(added)) {
		const current = merged[key];

		if (current == null) {
			merged[key] = value;
		} else if (typeof current !== "string" && typeof value !== "string") {
			merged[key] = addMessages(current, value);
		}
	}

	return sort(merged);
}

/** Returns the messages which are not in the previous ones. */
export function getAddedMessages(previous: Messages, current: Messages): Messages {
	const added: Messages = {};

	for (const [key, value] of Object.entries(current)) {
		const before = previous[key];

		if (before == null) {
			added[key] = value;
		} else if (typeof before !== "string" && typeof value !== "string") {
			const nested = getAddedMessages(before, value);
			if (Object.keys(nested).length > 0) {
				added[key] = nested;
			}
		}
	}

	return added;
}

/** Also removes messages which the app changed, but keeps those which it added next to them. */
export function removeMessages(existing: Messages, removed: Messages): Messages {
	const remaining: Messages = {};

	for (const [key, value] of Object.entries(existing)) {
		const other = removed[key];

		if (other == null) {
			remaining[key] = value;
		} else if (typeof other !== "string" && typeof value !== "string") {
			const nested = removeMessages(value, other);
			if (Object.keys(nested).length > 0) {
				remaining[key] = nested;
			}
		}
	}

	return remaining;
}
