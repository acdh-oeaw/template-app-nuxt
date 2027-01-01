import type { AnchorHTMLAttributes } from "vue";

/**
 * What the app can rely on, independent of the component library. Each implementation must have
 * this behavior, so don't add types or options of the library here.
 *
 * All components pass `class` on to their element.
 */

interface DefaultSlot {
	default: () => unknown;
}

/**
 * Contains a trigger, and a panel which it opens and closes. Escape closes the panel as well. When
 * focus is in the panel while it closes, it moves to the trigger.
 */
export interface CollapsibleProps {
	open: boolean;
}

export interface CollapsibleEmits {
	"update:open": [open: boolean];
}

export type CollapsibleSlots = DefaultSlot;

/** Button which tells assistive technology whether the panel is open. Needs content with a text. */
export type CollapsibleTriggerSlots = DefaultSlot;

/** Is in the html when closed, and always visible without javascript. */
export type CollapsiblePanelSlots = DefaultSlot;

/** Navigation landmark with a list. Contains items and dropdowns. At most one dropdown is open. */
export interface NavigationMenuProps {
	/** Names the landmark. */
	label: string;
}

export type NavigationMenuSlots = DefaultSlot;

/** List item for a link. */
export type NavigationMenuItemSlots = DefaultSlot;

/**
 * List item with a button, which opens a list below it. Closes with escape, a click outside, when
 * focus leaves the navigation, and when a link is selected. Its links are in the html when closed.
 * The button is marked when one of them has `aria-current="page"`.
 */
export interface NavigationMenuDropdownProps {
	/** Text of the button. */
	label: string;
}

/** List items. */
export type NavigationMenuDropdownSlots = DefaultSlot;

/** Has no element, so that the app can use the link component of its router. */
export interface NavigationMenuLinkSlots {
	default: (props: {
		/** Must be bound to the link. */
		attributes: AnchorHTMLAttributes;
	}) => unknown;
}
