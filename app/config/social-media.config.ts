interface SocialMediaLink {
	href: string;
	icon: string;
	/** Key of the label in `SocialMediaLinks.links` in `i18n/messages/`. */
	kind: string;
}

/** Profiles of the publisher, shown in the footer, and added to the json-ld metadata as `sameAs`. */
export const socialMediaLinks = [
	{
		kind: "bluesky",
		href: "https://bsky.app/profile/acdh-oeaw.bsky.social",
		icon: "simple-icons:bluesky",
	},
	{ kind: "github", href: "https://github.com/acdh-oeaw", icon: "simple-icons:github" },
	{
		kind: "instagram",
		href: "https://www.instagram.com/acdh_oeaw/",
		icon: "simple-icons:instagram",
	},
	{
		kind: "linkedin",
		href: "https://www.linkedin.com/company/acdh",
		icon: "simple-icons:linkedin",
	},
	{ kind: "mastodon", href: "https://fedihum.org/@acdhch_oeaw", icon: "simple-icons:mastodon" },
	{ kind: "website", href: "https://www.oeaw.ac.at/acdh", icon: "lucide:globe" },
	{ kind: "youtube", href: "https://www.youtube.com/@acdh-oeaw", icon: "simple-icons:youtube" },
] as const satisfies Array<SocialMediaLink>;
