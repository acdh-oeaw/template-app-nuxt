import { createServer } from "node:http";

/**
 * Stands in for the Matomo server, so tests never send page views to a real one. Its `matomo.js` is
 * empty, so the commands of the app stay in `window._paq`, where the tests read them.
 *
 * It is a server and not a Playwright route, because every page loads the tracker, so every test
 * would need the route, and setting a route disables the http cache of the browser.
 *
 * @see {@link https://playwright.dev/docs/api/class-browsercontext#browser-context-route}
 */
export const matomoServer = createServer((request, response) => {
	switch (request.url?.split("?")[0]) {
		case "/matomo.js": {
			response.writeHead(200, { "content-type": "text/javascript" }).end();
			break;
		}
		case "/matomo.php": {
			response.writeHead(204).end();
			break;
		}
		default: {
			response.writeHead(404).end();
		}
	}
});
