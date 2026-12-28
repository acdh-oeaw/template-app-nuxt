import { isNonEmptyString } from "@acdh-oeaw/lib";
import { definePlugin } from "nitro";

import { registerTracing } from "#/server/utils/tracing.ts";

export default definePlugin((nitroApp) => {
	/** Standard names, which the exporter reads as well, so they are not part of the runtime config. */
	// oxlint-disable-next-line node/no-process-env
	const { OTEL_EXPORTER_OTLP_ENDPOINT: endpoint, OTEL_SERVICE_NAME: serviceName } = process.env;

	if (import.meta.prerender === true || !isNonEmptyString(endpoint)) {
		return;
	}

	const shutdown = registerTracing(isNonEmptyString(serviceName) ? serviceName : "unknown_service");

	/** Nitro waits for the promise, but its types don't allow one. */
	// oxlint-disable-next-line typescript/strict-void-return
	nitroApp.hooks.hook("close", shutdown);
});
