/** Labels are in `SocialMediaLinks.links` in `i18n/messages/`. */
export const socialMediaIcons = {
	bluesky: "simple-icons:bluesky",
	github: "simple-icons:github",
	instagram: "simple-icons:instagram",
	linkedin: "simple-icons:linkedin",
	mastodon: "simple-icons:mastodon",
	rss: "lucide:rss",
	website: "lucide:globe",
	youtube: "simple-icons:youtube",
} as const;

interface SocialMediaLink {
	/** Url, or a path in the app without the locale, like `/rss.xml`. */
	href: string;
	kind: keyof typeof socialMediaIcons;
}

interface SocialMediaLinks {
	/** Profiles of the project itself, not of its publisher. */
	project: Array<SocialMediaLink>;
	publisher: Array<SocialMediaLink>;
}

/** Shown in the footer, and added to the json-ld metadata as `sameAs`, except feeds. */
export const socialMediaLinks: SocialMediaLinks = {
	project: [],
	publisher: [
		{ kind: "bluesky", href: "https://bsky.app/profile/acdh-oeaw.bsky.social" },
		{ kind: "github", href: "https://github.com/acdh-oeaw" },
		{ kind: "instagram", href: "https://www.instagram.com/acdh_oeaw/" },
		{ kind: "linkedin", href: "https://www.linkedin.com/company/acdh" },
		{ kind: "mastodon", href: "https://fedihum.org/@acdhch_oeaw" },
		{ kind: "website", href: "https://www.oeaw.ac.at/acdh" },
		{ kind: "youtube", href: "https://www.youtube.com/@acdh-oeaw" },
	],
};

/** Without feeds, which don't identify who publishes them. */
export function getProfileUrls(links: Array<SocialMediaLink>): Array<string> {
	return links.filter(({ kind }) => kind !== "rss").map(({ href }) => href);
}
