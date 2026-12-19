import { definePlugin } from "nitro";

import { logError, logger } from "../utils/log.ts";
import { serializeRequest } from "../utils/sanitize.ts";

const healthCheckPaths = new Set(["/api/health/live", "/api/health/ready"]);

/**
 * Logs requests and errors with Nitro runtime hooks, which only rely on web `Request` and
 * `Response` objects, and therefore work on every runtime.
 */
export default definePlugin((nitroApp) => {
	if (process.env.NODE_ENV !== "production") {
		return;
	}

	const startTimes = new WeakMap<object, number>();

	nitroApp.hooks.hook("request", (event) => {
		startTimes.set(event, performance.now());
	});

	nitroApp.hooks.hook("response", (response, event) => {
		/** Skip successful health checks to avoid log noise from kubernetes probes. */
		if (healthCheckPaths.has(new URL(event.req.url).pathname) && response.status < 400) {
			return;
		}

		const startTime = startTimes.get(event);

		logger.info({
			req: serializeRequest(event.req),
			res: { statusCode: response.status },
			responseTime: startTime == null ? undefined : Math.round(performance.now() - startTime),
		});
	});

	nitroApp.hooks.hook("error", (error, { event }) => {
		logError(logger, error, event?.req);
	});
});
