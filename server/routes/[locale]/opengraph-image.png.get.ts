import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { defineEventHandler, getRouterParam } from "nuxt/server";
import satori from "satori";
import sharp from "sharp";
import * as v from "valibot";

import { locales } from "#/app/config/i18n.config.ts";
import { openGraphImage } from "#/app/config/opengraph-image.config.ts";
import { createServerI18n } from "#/server/utils/server-i18n.ts";

const { height, type, width } = openGraphImage;

async function createImages() {
	const fontData = await readFile(
		join(process.cwd(), "public", "assets", "fonts", "inter-semibold.ttf"),
	);

	const logo = await readFile(join(process.cwd(), "public", "assets", "images", "logo-light.svg"));
	const logoSrc = `data:image/svg+xml;base64,${logo.toString("base64")}`;

	const images = new Map<string, Buffer>();

	for (const locale of locales) {
		const { t } = createServerI18n(locale);

		const title = t("DefaultLayout.meta.title");
		const description = t("DefaultLayout.meta.description");

		// oxlint-disable-next-line no-await-in-loop -- images are only rendered once.
		const svg = await satori(
			{
				type: "div",
				props: {
					lang: locale,
					style: {
						display: "flex",
						flexDirection: "column",
						gap: 32,
						justifyContent: "center",
						alignItems: "center",
						width: "100%",
						height: "100%",
						padding: 16,
						backgroundColor: "#fff",
					},
					children: [
						{
							type: "img",
							props: {
								src: logoSrc,
								width: 200,
								height: 234,
							},
						},
						{
							type: "div",
							props: {
								style: {
									display: "flex",
									flexDirection: "column",
									alignItems: "center",
									justifyContent: "center",
									gap: 16,
								},
								children: [
									{
										type: "div",
										props: {
											style: {
												fontWeight: 600,
												fontSize: 48,
												textAlign: "center",
												textWrap: "balance",
												/** @see {@link https://github.com/vercel/satori/issues/498} */
												wordBreak: "break-word",
											},
											children: title,
										},
									},
									{
										type: "div",
										props: {
											style: {
												color: "#787f7f",
												fontWeight: 600,
												fontSize: 24,
												textAlign: "center",
												textWrap: "balance",
												/** @see {@link https://github.com/vercel/satori/issues/498} */
												wordBreak: "break-word",
											},
											children: description,
										},
									},
								],
							},
						},
					],
				},
			},
			{
				width,
				height,
				fonts: [{ name: "Inter", data: fontData, weight: 600, style: "normal" }],
			},
		);

		// oxlint-disable-next-line no-await-in-loop -- images are only rendered once.
		const png = await sharp(Buffer.from(svg)).png().toBuffer();
		images.set(locale, png);
	}

	return images;
}

const localeSchema = v.picklist(locales);
let imagesPromise: ReturnType<typeof createImages> | undefined;

export default defineEventHandler(async (event) => {
	const images = await (imagesPromise ??= createImages().catch((error: unknown) => {
		imagesPromise = undefined;
		throw error;
	}));
	const locale = v.parse(localeSchema, getRouterParam(event, "locale"));

	event.res.headers.set("content-type", type);
	event.res.headers.set("cache-control", "public, max-age=31536000, immutable");

	return images.get(locale)!;
});
