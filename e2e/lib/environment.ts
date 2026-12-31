import { existsSync } from "node:fs";
import { createServer, type Server } from "node:net";
import { join } from "node:path";
import { loadEnvFile } from "node:process";

/** Load env files here so the VS Code Playwright extension also picks them up. */
for (const fileName of [".env.test.local", ".env.local", ".env.test", ".env"]) {
	const filePath = join(import.meta.dirname, "../..", fileName);
	if (existsSync(filePath)) {
		loadEnvFile(filePath);
	}
}

function listen(port: number): Promise<Server> {
	return new Promise((resolve, reject) => {
		const server = createServer();
		server.once("error", reject);
		server.listen(port, () => {
			resolve(server);
		});
	});
}

async function isFree(port: number): Promise<boolean> {
	try {
		const server = await listen(port);
		server.close();
		return true;
	} catch {
		return false;
	}
}

/** Finds a free port for the app, where the next port is free as well, for the stand-in server. */
async function findFreePort(): Promise<number> {
	for (;;) {
		const server = await listen(0);
		const address = server.address();
		server.close();
		if (address != null && typeof address === "object" && (await isFree(address.port + 1))) {
			return address.port;
		}
	}
}

/** Only a server on a port which was chosen explicitly can be known to belong to this app. */
export const isPortPinned = Boolean(process.env.E2E_PORT);

export const port = isPortPinned ? Number(process.env.E2E_PORT) : await findFreePort();

if (!Number.isInteger(port) || port < 1 || port > 65_534) {
	throw new Error("E2E_PORT must be an integer between 1 and 65534.");
}

export const standInPort = port + 1;
export const baseUrl = `http://localhost:${String(port)}`;

/** Test workers and the web server inherit these, so the build and the tests use the same settings. */
Object.assign(process.env, {
	E2E_PORT: String(port),
	NUXT_PUBLIC_APP_BASE_URL: baseUrl,
	NUXT_PUBLIC_APP_GOOGLE_SITE_VERIFICATION: "e2e-google-site-verification",
	NUXT_PUBLIC_APP_IMPRINT_SERVICE_BASE_URL: `http://localhost:${String(standInPort)}`,
	NUXT_PUBLIC_APP_MATOMO_BASE_URL: `http://localhost:${String(standInPort)}`,
	NUXT_PUBLIC_APP_MATOMO_ID: "1",
	OTEL_EXPORTER_OTLP_ENDPOINT: `http://localhost:${String(standInPort)}`,
	OTEL_SERVICE_NAME: "e2e",
});
