/**
 * Pages which the tests expect in the sitemap, and check for accessibility issues. `search` is only
 * used for the latter, for pages which show more with search params.
 */
export const pages: Record<string, { pathname: string; search?: string }> = {
	index: { pathname: "" },
	accessibility: { pathname: "/accessibility" },
	imprint: { pathname: "/imprint" },
};
