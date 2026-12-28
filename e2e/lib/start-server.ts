import { execFileSync } from "node:child_process";
import { once } from "node:events";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { baseUrl, isPortPinned, port, standInPort } from "#/e2e/lib/environment.ts";
import { standInServer } from "#/e2e/lib/stand-in-server.ts";

if (!isPortPinned) {
	throw new Error("Set E2E_PORT, so that the tests can find this server.");
}

const projectRoot = join(import.meta.dirname, "../..");

/** Playwright sets `NODE_ENV` to "test". */
process.env.NODE_ENV = "production";
process.env.PORT = String(port);

standInServer.listen(standInPort);
await once(standInServer, "listening");
/** Do not keep the process running when the app shuts down. */
standInServer.unref();

/** The `e2e` environment in `nuxt.config.ts` sets separate build directories. */
execFileSync("pnpm", ["run", "build", "--envName", "e2e"], { cwd: projectRoot, stdio: "inherit" });

await import(pathToFileURL(join(projectRoot, ".e2e/output/server/index.mjs")).href);

process.stdout.write(`Test server is running at ${baseUrl}\n`);
