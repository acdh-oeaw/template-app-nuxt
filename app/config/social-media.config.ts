/** Labels are in `SocialMediaLinks.links` in `i18n/messages/`. */
export const socialMediaIcons = {
	bluesky: "simple-icons:bluesky",
	github: "simple-icons:github",
	instagram: "simple-icons:instagram",
	linkedin: "simple-icons:linkedin",
	mastodon: "simple-icons:mastodon",
	website: "lucide:globe",
	youtube: "simple-icons:youtube",
} as const;

interface SocialMediaLink {
	href: string;
	kind: keyof typeof socialMediaIcons;
}

interface SocialMediaLinks {
	/** Profiles of the project itself, not of its publisher. */
	project: Array<SocialMediaLink>;
	publisher: Array<SocialMediaLink>;
}

/** Shown in the footer, and added to the json-ld metadata as `sameAs`. */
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
