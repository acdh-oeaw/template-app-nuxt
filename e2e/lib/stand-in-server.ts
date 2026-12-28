import { createServer } from "node:http";

/** With elements which the app styles, like headings and links. */
const imprints: Record<string, string> = {
	de: `<h2>Offenlegung</h2>
<h3>Medieninhaber</h3>
<p><a href="https://www.oeaw.ac.at">Österreichische Akademie der Wissenschaften</a><br>Wien, Österreich</p>`,
	en: `<h2>Legal disclosure</h2>
<h3>Media owner</h3>
<p><a href="https://www.oeaw.ac.at/en/">Austrian Academy of Sciences</a><br>Vienna, Austria</p>`,
};

/** Protobuf messages. */
const traces: Array<Buffer> = [];

/**
 * Stands in for external services, so tests don't depend on them:
 *
 * - The Matomo server, so tests never send page views to a real one. Its `matomo.js` is empty, so the
 *   commands of the app stay in `window._paq`, where the tests read them.
 * - The imprint service, which responds to `/<service id>?locale=<locale>`.
 * - The OpenTelemetry collector, which returns the traces it received, so tests can read them.
 *
 * It is a server and not a Playwright route, because the app requests the imprint on the server,
 * and every page loads the tracker, so every test would need the route, and setting a route
 * disables the http cache of the browser.
 *
 * @see {@link https://playwright.dev/docs/api/class-browsercontext#browser-context-route}
 */
export const standInServer = createServer((request, response) => {
	const { pathname, searchParams } = new URL(request.url ?? "/", "http://localhost");
	const imprint = /^\/\d+$/.test(pathname) ? imprints[searchParams.get("locale") ?? ""] : undefined;

	if (pathname === "/matomo.js") {
		response.writeHead(200, { "content-type": "text/javascript" }).end();
	} else if (pathname === "/matomo.php") {
		response.writeHead(204).end();
	} else if (pathname === "/v1/traces" && request.method === "POST") {
		request.on("data", (chunk: Buffer) => {
			traces.push(chunk);
		});
		request.on("end", () => {
			response.writeHead(200).end();
		});
	} else if (pathname === "/v1/traces") {
		response
			.writeHead(200, { "content-type": "application/octet-stream" })
			.end(Buffer.concat(traces));
	} else if (imprint != null) {
		response.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(imprint);
	} else {
		response.writeHead(404).end();
	}
});
