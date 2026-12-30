import { isIPv6 } from "node:net";

interface RateLimiterOptions {
	/** Requests per key in each window. */
	limit: number;
	windowMs: number;
}

/**
 * Counts requests in memory, so each instance of the app has its own limit, and a restart resets
 * it.
 */
export function createRateLimiter(options: RateLimiterOptions) {
	const { limit, windowMs } = options;
	const windows = new Map<string, { count: number; resetAt: number }>();

	return {
		/** Returns if the request is allowed. */
		consume(key: string): boolean {
			const now = Date.now();

			for (const [windowKey, { resetAt }] of windows) {
				if (resetAt <= now) {
					windows.delete(windowKey);
				}
			}

			const window = windows.get(key) ?? { count: 0, resetAt: now + windowMs };
			window.count += 1;
			windows.set(key, window);

			return window.count <= limit;
		},
	};
}

/**
 * Proxies append the address they received the request from, so clients can choose all entries
 * before the one which the outermost trusted proxy added.
 */
export function getForwardedAddress(
	forwardedFor: string | null,
	trustedProxyCount: number,
): string | undefined {
	if (trustedProxyCount < 1) {
		return undefined;
	}

	const address = forwardedFor?.split(",").at(-trustedProxyCount)?.trim();

	return address === "" ? undefined : address;
}

/**
 * Uses the /64 network of IPv6 addresses, because clients usually have a whole one, and could use a
 * new address for each request.
 */
export function getAddressKey(address: string): string {
	if (!isIPv6(address) || address.includes(".")) {
		return address.replace(/^::f{4}:/i, "");
	}

	const [head = "", tail] = address.toLowerCase().split("::");
	const headGroups = head === "" ? [] : head.split(":");
	const tailGroups = tail == null || tail === "" ? [] : tail.split(":");
	const zeros = Array.from({ length: 8 - headGroups.length - tailGroups.length }, () => "0");

	return [...headGroups, ...zeros, ...tailGroups]
		.slice(0, 4)
		.map((group) => group.replace(/^0+(?=.)/, ""))
		.join(":");
}
