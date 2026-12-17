import { join } from "node:path";
import { pathToFileURL } from "node:url";

process.env.NODE_ENV = "production";
process.env.PORT = process.argv[2] ?? "3000";

await import(pathToFileURL(join(import.meta.dirname, "../../.output/server/index.mjs")).href);
