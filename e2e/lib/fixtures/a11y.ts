import type { Page } from "@playwright/test";
import type { ElementContext, Result, RunOptions } from "axe-core";
import { checkA11y, getViolations, injectAxe } from "axe-playwright";

export interface AccessibilityScanner {
	check: (params?: { selector?: ElementContext; skipFailures?: boolean }) => Promise<void>;
	getViolations: (params?: {
		options?: RunOptions;
		selector?: ElementContext;
	}) => Promise<Array<Result>>;
}

/** Axe disables this rule by default, but WCAG 2.2 AA requires it. */
const rules: RunOptions["rules"] = { "target-size": { enabled: true } };

export async function createAccessibilityScanner(page: Page): Promise<AccessibilityScanner> {
	await injectAxe(page);

	return {
		check(params?: { selector?: ElementContext; skipFailures?: boolean }) {
			return checkA11y(
				page,
				params?.selector,
				{ axeOptions: { rules }, detailedReport: true },
				params?.skipFailures,
			);
		},
		getViolations(params?: { options?: RunOptions; selector?: ElementContext }) {
			return getViolations(page, params?.selector, {
				...params?.options,
				rules: { ...rules, ...params?.options?.rules },
			});
		},
	};
}
