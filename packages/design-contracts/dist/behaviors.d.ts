import type { DesignSystemDirection } from "./design-system-provider.js";
import { type CheckboxState } from "./selection-helpers.js";
export { checkboxBehaviorDefaults, getCheckboxNextState, reconcileCheckboxSelection, resolveScrollRevealOffset, toggleCheckboxSelection, type CheckboxState, type MixedCheckboxActivation, } from "./selection-helpers.js";
/** Platform-neutral behavior vocabulary shared by renderer acceptance tests. */
export type InteractionState = "idle" | "hover" | "focusVisible" | "pressed" | "dragged";
export type AvailabilityState = "enabled" | "disabled" | "readOnly" | "busy";
export type ValueState = "empty" | "filled" | "checked" | "mixed" | "selected" | "open" | "expanded";
export type ValidationState = "valid" | "invalid";
export type ContentState = "idle" | "loading" | "loadingMore" | "empty" | "error" | "complete";
export type TabsActivationMode = "automatic" | "manual";
export type TabsMountPolicy = "active" | "visited" | "always";
export type TabsPanelMode = "keyed" | "dynamic";
export type TabsOrientation = "horizontal" | "vertical";
export type TabsDirection = DesignSystemDirection;
export type SelectionOrientation = "horizontal" | "vertical";
export type SelectionDirection = DesignSystemDirection;
/** Stable option anatomy shared by CheckboxGroup and RadioGroup renderers. */
export type SelectionItemDescriptor<Key extends string = string> = Readonly<{
    id: Key;
    label: string;
    description?: string;
    disabled?: boolean;
}>;
/** A group needs either visible copy or an explicit accessible name. */
export type SelectionGroupLabel = Readonly<{
    label: string;
    accessibilityLabel?: string;
}> | Readonly<{
    label?: never;
    accessibilityLabel: string;
}>;
export type ControlledCheckboxState = Readonly<{
    checked: CheckboxState;
    defaultChecked?: never;
    onCheckedChange(checked: boolean): void;
}>;
export type UncontrolledCheckboxState = Readonly<{
    checked?: never;
    defaultChecked?: CheckboxState;
    onCheckedChange?: (checked: boolean) => void;
}>;
export type CheckboxSelection = ControlledCheckboxState | UncontrolledCheckboxState;
export type ControlledCheckboxGroupSelection<Key extends string = string> = Readonly<{
    value: ReadonlySet<Key>;
    defaultValue?: never;
    onValueChange(value: ReadonlySet<Key>): void;
}>;
export type UncontrolledCheckboxGroupSelection<Key extends string = string> = Readonly<{
    value?: never;
    defaultValue?: ReadonlySet<Key>;
    onValueChange?: (value: ReadonlySet<Key>) => void;
}>;
export type CheckboxGroupSelection<Key extends string = string> = ControlledCheckboxGroupSelection<Key> | UncontrolledCheckboxGroupSelection<Key>;
export type ControlledRadioGroupSelection<Key extends string = string> = Readonly<{
    value: Key | null;
    defaultValue?: never;
    onValueChange(value: Key): void;
}>;
export type UncontrolledRadioGroupSelection<Key extends string = string> = Readonly<{
    value?: never;
    defaultValue?: Key | null;
    onValueChange?: (value: Key) => void;
}>;
export type RadioGroupSelection<Key extends string = string> = ControlledRadioGroupSelection<Key> | UncontrolledRadioGroupSelection<Key>;
export type SelectionNavigationIntent = "next" | "previous" | "first" | "last";
/** Resolves a renderer's required name while rejecting type-valid blank copy. */
export declare function resolveControlAccessibleName(label: string | undefined, accessibilityLabel: string | undefined, controlName?: string): string;
export declare const selectionGroupBehaviorDefaults: {
    readonly orientation: "vertical";
    readonly direction: "ltr";
};
export declare const radioGroupBehaviorDefaults: {
    readonly loop: true;
    readonly orientation: "vertical";
    readonly direction: "ltr";
};
export declare const selectBehaviorDefaults: {
    readonly disallowEmptySelection: false;
    readonly loop: false;
};
export declare const comboboxBehaviorDefaults: {
    readonly filtering: "local";
    readonly loop: false;
};
/** Throws before a renderer can expose ambiguous or unreachable selection state. */
export declare function validateSelectionItems<Key extends string>(items: readonly SelectionItemDescriptor<Key>[]): void;
export declare function validateCheckboxSelection<Key extends string>(items: readonly SelectionItemDescriptor<Key>[], current: ReadonlySet<Key>): void;
export declare function resolveInitialRadioValue<Key extends string>(items: readonly SelectionItemDescriptor<Key>[], requestedValue: Key | null | undefined, required?: boolean): Key | null;
export declare function validateRadioSelection<Key extends string>(items: readonly SelectionItemDescriptor<Key>[], current: Key | null): void;
/** Returns the only enabled radio that may enter the Web tab order. */
export declare function resolveRadioTabStop<Key extends string>(items: readonly SelectionItemDescriptor<Key>[], selectedValue: Key | null): Key | undefined;
/** Reconciles an uncontrolled radio when its selected item leaves the collection. */
export declare function reconcileRadioSelection<Key extends string>(items: readonly SelectionItemDescriptor<Key>[], current: Key | null, required?: boolean): Key | null;
export declare function getSelectionNavigationIntent(key: WebKeyboardKey, orientation: SelectionOrientation, direction: SelectionDirection): SelectionNavigationIntent | undefined;
export declare function getRadioNavigationTarget<Key extends string>(items: readonly SelectionItemDescriptor<Key>[], currentId: Key | null | undefined, intent: SelectionNavigationIntent, loop?: boolean): Key | undefined;
/** Platform-neutral item anatomy shared by Web and native Tabs renderers. */
export type TabDescriptor<Key extends string = string> = Readonly<{
    id: Key;
    label: string;
    disabled?: boolean;
}>;
export type ControlledTabsSelection<Key extends string = string> = Readonly<{
    value: Key;
    defaultValue?: never;
    onValueChange(value: Key): void;
}>;
export type UncontrolledTabsSelection<Key extends string = string> = Readonly<{
    value?: never;
    defaultValue?: Key;
    onValueChange?: (value: Key) => void;
}>;
export type TabsSelection<Key extends string = string> = ControlledTabsSelection<Key> | UncontrolledTabsSelection<Key>;
export type TabNavigationIntent = "next" | "previous" | "first" | "last";
export declare function getTabNavigationIntent(key: WebKeyboardKey, orientation: TabsOrientation, direction: TabsDirection): TabNavigationIntent | undefined;
/** Validates collection identity and resolves the only safe initial selection. */
export declare function resolveInitialTabValue<Key extends string>(items: readonly TabDescriptor<Key>[], requestedValue?: Key): Key | undefined;
/** Shared roving-focus math; renderers still own DOM/native focus APIs. */
export declare function getTabNavigationTarget<Key extends string>(items: readonly TabDescriptor<Key>[], currentId: Key, intent: TabNavigationIntent, loop?: boolean): Key | undefined;
export type BehaviorStateAxis = "interaction" | "availability" | "value" | "validation" | "content";
export type WebKeyboardKey = "Tab" | "Enter" | "Space" | "Escape" | "ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight" | "Home" | "End"
/** TagsInput removes the previous tag with it; no other contract needed it before. */
 | "Backspace" | "PageUp" | "PageDown" | "F8" | "Typeahead";
export type NativeAccessibilityState = "disabled" | "selected" | "checked" | "busy" | "expanded";
export type BehaviorContract = Readonly<{
    /** Controlled/uncontrolled state triplets only. */
    controlled: readonly string[];
    /** Read-only inputs which do not form a controlled state axis. */
    inputs?: readonly string[];
    /** Emitted events which do not themselves own state. */
    events?: readonly string[];
    configuration?: Readonly<Record<string, readonly string[]>>;
    defaults?: Readonly<Record<string, string | number | boolean>>;
    stateAxes: Readonly<Partial<Record<BehaviorStateAxis, readonly string[]>>>;
    web: Readonly<{
        roles: readonly string[];
        keyboard: readonly WebKeyboardKey[];
        focus: "native" | "roving" | "activeDescendant" | "trap" | "restore" | "none";
        dismiss?: readonly ("escape" | "outside" | "selection" | "blur" | "timeout" | "action" | "press" | "close-action" | "swipe" | "programmatic")[];
    }>;
    native: Readonly<{
        roles: readonly string[];
        states: readonly NativeAccessibilityState[];
        actions: readonly string[];
        dismiss?: readonly ("back" | "swipe" | "outside" | "selection" | "timeout" | "action" | "press" | "close-action" | "programmatic")[];
    }>;
    scenarios: readonly string[];
}>;
/** Safe behavior defaults: automatic activation is opt-in for instant panels. */
export declare const tabsBehaviorDefaults: {
    readonly activationMode: "manual";
    readonly mountPolicy: "active";
    readonly panelMode: "keyed";
    readonly orientation: "horizontal";
    readonly direction: "ltr";
    readonly loop: true;
};
/**
 * Behavior is data, not a React implementation. Web/RN renderers can use any
 * suitable primitive while running the same scenarios and exposing the same
 * controlled state names.
 */
export declare const behaviorRegistry: {
    readonly link: {
        readonly controlled: readonly [];
        readonly inputs: readonly ["destination", "label"];
        readonly stateAxes: {
            readonly interaction: readonly ["idle", "hover", "focusVisible", "pressed"];
        };
        readonly web: {
            readonly roles: readonly ["link"];
            readonly keyboard: readonly ["Tab", "Enter"];
            readonly focus: "native";
        };
        readonly native: {
            readonly roles: readonly ["link"];
            readonly states: readonly [];
            readonly actions: readonly ["activate"];
        };
        readonly scenarios: readonly ["href-is-the-destination-source-of-truth", "web-renders-a-real-anchor-and-preserves-modifier-context-navigation", "native-internal-destination-uses-router-link-semantics", "native-external-destination-uses-platform-linking-and-reports-failure", "link-never-exposes-disabled-action-or-visited-application-state", "download-remains-a-separate-platform-workflow", "visible-label-owns-one-accessible-name", "leading-and-trailing-icons-are-decorative-semantic-icons", "logical-icon-direction-follows-rtl", "inline-link-has-a-persistent-non-color-cue", "standalone-link-target-is-at-least-forty-four-units", "destination-link-never-contains-another-interactive-descendant"];
    };
    readonly field: {
        readonly controlled: readonly ["value", "defaultValue", "onValueChange"];
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "disabled", "readOnly"];
            readonly validation: readonly ["valid", "invalid"];
            readonly content: readonly ["idle", "loading", "error"];
        };
        readonly web: {
            readonly roles: readonly ["textbox"];
            readonly keyboard: readonly ["Tab"];
            readonly focus: "native";
        };
        readonly native: {
            readonly roles: readonly ["text"];
            readonly states: readonly ["disabled"];
            readonly actions: readonly ["focus", "setText"];
        };
        readonly scenarios: readonly ["label-description-error-linkage", "invalid-plus-focus", "disabled-suppresses-edit"];
    };
    readonly searchField: {
        readonly controlled: readonly ["value", "defaultValue", "onValueChange", "onClear"];
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "disabled", "busy"];
            readonly value: readonly ["empty", "filled"];
            readonly validation: readonly ["valid", "invalid"];
            readonly content: readonly ["idle", "loading", "error"];
        };
        readonly web: {
            readonly roles: readonly ["searchbox", "button"];
            readonly keyboard: readonly ["Tab", "Enter"];
            readonly focus: "native";
        };
        readonly native: {
            readonly roles: readonly ["text", "button"];
            readonly states: readonly ["disabled", "busy"];
            readonly actions: readonly ["focus", "setText", "clear"];
        };
        readonly scenarios: readonly ["clear-has-name", "empty-hides-clear", "invalid-plus-focus", "busy-preserves-query"];
    };
    readonly checkbox: {
        readonly controlled: readonly ["checked", "defaultChecked", "onCheckedChange"];
        readonly configuration: {
            readonly mixedActivation: readonly ["check", "uncheck"];
        };
        readonly defaults: {
            readonly mixedActivation: "check";
        };
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "disabled", "readOnly"];
            readonly value: readonly ["checked", "mixed"];
            readonly validation: readonly ["valid", "invalid"];
        };
        readonly web: {
            readonly roles: readonly ["checkbox"];
            readonly keyboard: readonly ["Tab", "Space"];
            readonly focus: "native";
        };
        readonly native: {
            readonly roles: readonly ["checkbox"];
            readonly states: readonly ["disabled", "checked"];
            readonly actions: readonly ["activate"];
        };
        readonly scenarios: readonly ["visible-label-is-accessible-name", "mixed-is-announced-and-activates-to-default", "disabled-and-read-only-suppress-change", "controlled-value-never-mutates-internally", "required-and-invalid-support-are-linked"];
    };
    readonly checkboxGroup: {
        readonly controlled: readonly ["value", "defaultValue", "onValueChange"];
        readonly configuration: {
            readonly orientation: readonly ["horizontal", "vertical"];
            readonly direction: readonly ["ltr", "rtl"];
        };
        readonly defaults: {
            readonly orientation: "vertical";
            readonly direction: "ltr";
        };
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "disabled", "readOnly"];
            readonly value: readonly ["checked"];
            readonly validation: readonly ["valid", "invalid"];
        };
        readonly web: {
            readonly roles: readonly ["group", "checkbox"];
            readonly keyboard: readonly ["Tab", "Space"];
            readonly focus: "native";
        };
        readonly native: {
            readonly roles: readonly ["checkbox"];
            readonly states: readonly ["disabled", "checked"];
            readonly actions: readonly ["activate"];
        };
        readonly scenarios: readonly ["each-enabled-checkbox-is-a-tab-stop", "space-toggles-only-focused-checkbox", "group-label-description-and-error-are-linked", "disabled-selected-item-is-retained-but-not-activated", "change-emits-a-fresh-set", "duplicate-and-unknown-ids-are-rejected", "uncontrolled-selection-reconciles-collection-mutation", "required-and-invalid-are-announced", "no-nested-interactive-descendants"];
    };
    readonly radioGroup: {
        readonly controlled: readonly ["value", "defaultValue", "onValueChange"];
        readonly configuration: {
            readonly orientation: readonly ["horizontal", "vertical"];
            readonly direction: readonly ["ltr", "rtl"];
            readonly loop: readonly ["true", "false"];
        };
        readonly defaults: {
            readonly loop: true;
            readonly orientation: "vertical";
            readonly direction: "ltr";
        };
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "disabled", "readOnly"];
            readonly value: readonly ["checked", "selected"];
            readonly validation: readonly ["valid", "invalid"];
        };
        readonly web: {
            readonly roles: readonly ["radiogroup", "radio"];
            readonly keyboard: readonly ["Tab", "Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"];
            readonly focus: "roving";
        };
        readonly native: {
            readonly roles: readonly ["radio"];
            readonly states: readonly ["disabled", "checked"];
            readonly actions: readonly ["activate"];
        };
        readonly scenarios: readonly ["at-most-one-selection-and-nullable-initial-value", "checked-or-first-enabled-is-the-only-tab-stop", "arrow-focuses-and-selects-while-skipping-disabled", "orientation-direction-and-loop-control-navigation", "space-selects-focused-radio", "group-label-description-and-error-are-linked", "disabled-selected-item-is-retained-with-enabled-tab-stop", "required-invalid-and-read-only-are-announced", "controlled-value-never-mutates-internally", "duplicate-and-unknown-ids-are-rejected"];
    };
    readonly switch: {
        readonly controlled: readonly ["checked", "defaultChecked", "onCheckedChange"];
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "disabled"];
            readonly value: readonly ["checked"];
        };
        readonly web: {
            readonly roles: readonly ["switch"];
            readonly keyboard: readonly ["Tab", "Space"];
            readonly focus: "native";
        };
        readonly native: {
            readonly roles: readonly ["switch"];
            readonly states: readonly ["disabled", "checked"];
            readonly actions: readonly ["activate"];
        };
        readonly scenarios: readonly ["row-and-control-are-one-target", "checked-announced", "disabled-suppresses-change"];
    };
    readonly segmentedControl: {
        readonly controlled: readonly ["value", "defaultValue", "onValueChange"];
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "disabled"];
            readonly value: readonly ["selected"];
        };
        readonly web: {
            readonly roles: readonly ["radiogroup", "radio"];
            readonly keyboard: readonly ["Tab", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"];
            readonly focus: "roving";
        };
        readonly native: {
            readonly roles: readonly ["radio"];
            readonly states: readonly ["disabled", "checked"];
            readonly actions: readonly ["activate"];
        };
        readonly scenarios: readonly ["exactly-one-selected", "one-tab-stop", "arrow-selection", "selected-plus-focus"];
    };
    readonly chip: {
        readonly controlled: readonly ["selected", "onPress"];
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "disabled"];
            readonly value: readonly ["selected"];
        };
        readonly web: {
            readonly roles: readonly ["button", "radio", "checkbox"];
            readonly keyboard: readonly ["Tab", "Enter", "Space"];
            readonly focus: "native";
        };
        readonly native: {
            readonly roles: readonly ["button", "radio", "checkbox"];
            readonly states: readonly ["disabled", "checked"];
            readonly actions: readonly ["activate"];
        };
        readonly scenarios: readonly ["action-never-exposes-selection", "single-selection-uses-radio-checked", "multiple-selection-uses-checkbox-checked", "selected-plus-focus", "selection-indicator-is-not-color-only", "single-mode-composes-radio-group-behavior", "multiple-mode-composes-checkbox-group-behavior"];
    };
    readonly tabs: {
        readonly controlled: readonly ["value", "defaultValue", "onValueChange"];
        readonly configuration: {
            readonly activationMode: readonly ["automatic", "manual"];
            readonly mountPolicy: readonly ["active", "visited", "always"];
            readonly panelMode: readonly ["keyed", "dynamic"];
            readonly orientation: readonly ["horizontal", "vertical"];
            readonly direction: readonly ["ltr", "rtl"];
            readonly loop: readonly ["true", "false"];
        };
        readonly defaults: {
            readonly activationMode: "manual";
            readonly mountPolicy: "active";
            readonly panelMode: "keyed";
            readonly orientation: "horizontal";
            readonly direction: "ltr";
            readonly loop: true;
        };
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "disabled"];
            readonly value: readonly ["selected"];
        };
        readonly web: {
            readonly roles: readonly ["tablist", "tab", "tabpanel"];
            readonly keyboard: readonly ["Tab", "Enter", "Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"];
            readonly focus: "roving";
        };
        readonly native: {
            readonly roles: readonly ["tab"];
            readonly states: readonly ["disabled", "selected"];
            readonly actions: readonly ["activate"];
        };
        readonly scenarios: readonly ["tab-controls-panel", "one-tab-stop", "disabled-tab-skipped", "selected-plus-focus", "automatic-activation-only-for-instant-panels", "manual-activation-keeps-focus-and-selection-distinct", "active-mount-removes-inactive-panel", "always-mount-makes-inactive-panels-inert", "visited-mount-preserves-visited-panel-state", "horizontal-arrows-do-not-consume-up-down", "vertical-arrows-and-aria-orientation", "web-tablist-has-accessible-name", "every-tab-controls-an-existing-panel", "active-panel-labelled-by-selected-tab", "manual-focus-does-not-relabel-dynamic-panel", "dynamic-panel-preserves-host-instance", "dynamic-panel-requires-active-mount", "panel-enters-tab-order-when-content-has-no-focus-target", "rtl-navigation-follows-logical-direction", "first-enabled-tab-is-uncontrolled-default", "duplicate-and-disabled-selection-are-rejected", "controlled-selection-never-mutates-internally", "native-focus-does-not-select-without-activate", "inactive-mounted-panels-are-hidden-and-inert", "uncontrolled-selection-reconciles-collection-mutation"];
    };
    readonly bottomNavigation: {
        readonly controlled: readonly [];
        readonly inputs: readonly ["items", "selectedKey", "accessibilityLabel"];
        readonly events: readonly ["onActivate", "onLongPress"];
        readonly configuration: {
            readonly direction: readonly ["ltr", "rtl"];
            readonly keyboardBehavior: readonly ["hide", "remain"];
            readonly labels: readonly ["visible", "hidden"];
        };
        readonly defaults: {
            readonly direction: "ltr";
            readonly keyboardBehavior: "hide";
            readonly labels: "visible";
            readonly selection: "emphasis";
            readonly surface: "flat";
            readonly tone: "brand";
            readonly iconSize: "standard";
            readonly shape: "standard";
            readonly iconEmphasis: "scale";
            readonly primaryActionPlacement: "adjacent";
            readonly minItems: 2;
            readonly maxItems: 6;
        };
        readonly stateAxes: {
            readonly interaction: readonly ["idle", "hover", "focusVisible", "pressed"];
            readonly availability: readonly ["enabled", "disabled"];
            readonly value: readonly ["selected"];
        };
        readonly web: {
            readonly roles: readonly ["navigation", "list", "link"];
            readonly keyboard: readonly ["Tab", "Enter"];
            readonly focus: "native";
        };
        readonly native: {
            readonly roles: readonly ["tab", "button"];
            readonly states: readonly ["disabled", "selected"];
            readonly actions: readonly ["activate", "longpress"];
        };
        readonly scenarios: readonly ["two-to-five-stable-top-level-destinations", "router-selected-key-is-read-only-input", "activation-does-not-select-before-router-commit", "prevented-or-failed-navigation-keeps-current-selection", "reselect-is-distinct-from-navigation", "navigator-preserves-each-destination-state", "disabled-destination-suppresses-activation", "visible-label-always-names-a-decorative-icon", "selected-state-uses-icon-emphasis-and-label-weight-not-color-alone", "selected-content-and-focus-indicator-remain-simultaneously-visible", "centered-sibling-action-is-excluded-from-destination-collection", "badge-zero-is-hidden-and-visible-count-is-bounded", "badge-subtree-is-hidden-and-item-uses-one-resolved-accessibility-name", "badge-update-does-not-change-focus-selection-or-live-announce", "web-uses-a-labelled-navigation-landmark-and-real-links", "web-current-link-uses-aria-current-page", "web-preserves-modifier-click-and-does-not-use-tab-roles-or-roving-focus", "native-emits-tab-press-and-respects-default-prevented-before-navigation", "native-forwards-tab-long-press", "native-ios-may-use-button-plus-selected-when-tab-role-is-not-reliably-supported", "safe-area-padding-is-additive", "software-keyboard-hides-instead-of-lifting-the-navigation", "two-hundred-percent-text-wraps-without-fixed-item-height", "rtl-order-and-badge-anchor-follow-logical-direction", "targets-are-at-least-forty-four-units", "reduced-motion-removes-transform-without-changing-state"];
    };
    readonly disclosureGroup: {
        readonly controlled: readonly ["expandedKeys", "defaultExpandedKeys", "onExpandedChange"];
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "disabled"];
            readonly value: readonly ["expanded"];
        };
        readonly web: {
            readonly roles: readonly ["heading", "button", "region"];
            readonly keyboard: readonly ["Tab", "Enter", "Space", "ArrowUp", "ArrowDown", "Home", "End"];
            readonly focus: "native";
        };
        readonly native: {
            readonly roles: readonly ["button"];
            readonly states: readonly ["disabled", "expanded"];
            readonly actions: readonly ["activate"];
        };
        readonly scenarios: readonly ["single-and-multiple-invariants", "each-enabled-trigger-is-a-tab-stop", "toggle-keeps-trigger-focus", "panel-removed-when-collapsed", "disabled-trigger-suppresses-change", "reduced-motion"];
    };
    readonly menu: {
        readonly controlled: readonly ["open", "defaultOpen", "onOpenChange", "onAction", "onActionAfterDismiss", "selection", "asyncState"];
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "disabled"];
            readonly value: readonly ["open", "selected"];
            readonly content: readonly ["idle", "loading", "loadingMore", "empty", "error"];
        };
        readonly web: {
            readonly roles: readonly ["menu", "menuitem", "menuitemradio", "menuitemcheckbox"];
            readonly keyboard: readonly ["Enter", "Space", "Escape", "ArrowUp", "ArrowDown", "Home", "End", "Typeahead"];
            readonly focus: "restore";
            readonly dismiss: readonly ["escape", "outside", "selection"];
        };
        readonly native: {
            readonly roles: readonly ["menu", "menuitem"];
            readonly states: readonly ["disabled", "selected", "checked"];
            readonly actions: readonly ["activate"];
            readonly dismiss: readonly ["back", "outside", "selection"];
        };
        readonly scenarios: readonly ["action-and-single-close-after-selection", "on-action-does-not-depend-on-controlled-close", "after-dismiss-action-sequences-next-surface", "multiple-selection-keeps-menu-open", "disabled-item-skipped", "escape-or-back-restores-trigger", "danger-item-not-color-only", "loading-more-preserves-items-and-selection"];
    };
    readonly dialog: {
        readonly controlled: readonly ["open", "defaultOpen", "onOpenChange"];
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "busy"];
            readonly value: readonly ["open"];
        };
        readonly web: {
            readonly roles: readonly ["dialog"];
            readonly keyboard: readonly ["Tab", "Escape"];
            readonly focus: "trap";
            readonly dismiss: readonly ["escape", "outside"];
        };
        readonly native: {
            readonly roles: readonly ["dialog"];
            readonly states: readonly ["busy"];
            readonly actions: readonly ["dismiss"];
            readonly dismiss: readonly ["back", "outside"];
        };
        readonly scenarios: readonly ["title-description-linkage", "focus-trap-and-restore", "modal-isolation", "single-dismiss-callback"];
    };
    readonly alertDialog: {
        readonly controlled: readonly ["open", "defaultOpen", "onOpenChange"];
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "busy"];
            readonly value: readonly ["open"];
            readonly content: readonly ["idle", "loading", "error"];
        };
        readonly web: {
            readonly roles: readonly ["alertdialog"];
            readonly keyboard: readonly ["Tab", "Escape"];
            readonly focus: "trap";
            readonly dismiss: readonly ["escape"];
        };
        readonly native: {
            readonly roles: readonly ["alertdialog"];
            readonly states: readonly ["busy"];
            readonly actions: readonly ["confirm", "cancel"];
            readonly dismiss: readonly ["back"];
        };
        readonly scenarios: readonly ["visible-title-and-description-are-announced", "modal-isolation-and-tab-trap", "confirm-mode-cancel-is-initial-focus", "alert-mode-confirm-is-initial-focus", "outside-attempt-is-ignored-without-callback", "escape-or-back-cancels-when-idle", "busy-blocks-every-dismiss-and-duplicate-confirm", "confirm-action-runs-once", "error-is-announced-and-dialog-stays-open", "controlled-close-settles-programmatic-cancel", "unmount-settles-interrupted", "result-settles-once-after-exit", "focus-restores-after-every-close-path", "reduced-motion-still-completes-exit"];
    };
    readonly sheet: {
        readonly controlled: readonly ["open", "defaultOpen", "onOpenChange", "dismissPolicy"];
        readonly defaults: {
            readonly dismissible: true;
            readonly dismissWhileBusy: false;
            readonly outsideDismiss: true;
            readonly escapeOrBackDismiss: true;
            readonly swipeDismiss: true;
        };
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "busy"];
            readonly value: readonly ["open"];
        };
        readonly web: {
            readonly roles: readonly ["dialog"];
            readonly keyboard: readonly ["Tab", "Escape"];
            readonly focus: "trap";
            readonly dismiss: readonly ["escape", "outside"];
        };
        readonly native: {
            readonly roles: readonly ["dialog"];
            readonly states: readonly ["busy"];
            readonly actions: readonly ["dismiss"];
            readonly dismiss: readonly ["back", "outside"];
        };
        readonly scenarios: readonly ["focus-or-modal-isolation", "scroll-lock", "safe-area", "single-dismiss-callback", "busy-blocks-dismiss", "dismiss-reason-is-reported", "programmatic-owner-close-is-always-allowed", "swipe-requires-enabled-policy-and-gesture-capability", "successor-surface-opens-after-exit", "nested-modal-surfaces-are-forbidden", "reduced-motion-still-completes-dismiss"];
    };
    readonly select: {
        readonly controlled: readonly ["selectedKey", "defaultSelectedKey", "onSelectionChange", "open", "defaultOpen", "onOpenChange"];
        readonly inputs: readonly ["asyncState", "selectedItem"];
        readonly configuration: {
            readonly disallowEmptySelection: readonly ["true", "false"];
            readonly loop: readonly ["true", "false"];
        };
        readonly defaults: {
            readonly disallowEmptySelection: false;
            readonly loop: false;
        };
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "disabled", "readOnly", "busy"];
            readonly value: readonly ["empty", "selected", "open"];
            readonly validation: readonly ["valid", "invalid"];
            readonly content: readonly ["idle", "loading", "loadingMore", "empty", "error"];
        };
        readonly web: {
            readonly roles: readonly ["combobox", "listbox", "option"];
            readonly keyboard: readonly ["Tab", "Enter", "Space", "Escape", "ArrowUp", "ArrowDown", "Home", "End", "Typeahead"];
            readonly focus: "activeDescendant";
            readonly dismiss: readonly ["selection", "escape", "outside", "blur"];
        };
        readonly native: {
            readonly roles: readonly ["button", "dialog", "radio"];
            readonly states: readonly ["disabled", "checked", "busy", "expanded"];
            readonly actions: readonly ["activate", "dismiss"];
            readonly dismiss: readonly ["selection", "back", "outside"];
        };
        readonly scenarios: readonly ["visible-label-or-accessibility-label-names-trigger", "collection-ids-and-text-values-are-validated", "highlighted-option-is-distinct-from-committed-selection", "trigger-controls-the-mounted-listbox", "active-descendant-references-a-mounted-option", "active-option-scrolls-into-view", "disabled-options-are-skipped", "escape-closes-without-commit", "selection-requests-close-and-restores-trigger-focus", "controlled-owner-may-defer-a-selection-close-request", "removed-selection-is-reconciled", "loading-more-preserves-options-and-selection", "transient-async-pages-preserve-committed-key-and-copy", "empty-error-and-loading-are-announced", "options-have-no-nested-interactive-descendants"];
    };
    readonly combobox: {
        readonly controlled: readonly ["selectedKey", "defaultSelectedKey", "onSelectionChange", "inputValue", "defaultInputValue", "onInputValueChange", "open", "defaultOpen", "onOpenChange"];
        readonly inputs: readonly ["asyncState", "queryValue", "resultQuery", "selectedItem"];
        readonly events: readonly ["onCommit"];
        readonly configuration: {
            readonly filtering: readonly ["local", "external"];
            readonly loop: readonly ["true", "false"];
        };
        readonly defaults: {
            readonly filtering: "local";
            readonly loop: false;
        };
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "disabled", "readOnly", "busy"];
            readonly value: readonly ["empty", "filled", "selected", "open"];
            readonly validation: readonly ["valid", "invalid"];
            readonly content: readonly ["idle", "loading", "loadingMore", "empty", "error"];
        };
        readonly web: {
            readonly roles: readonly ["combobox", "listbox", "option"];
            readonly keyboard: readonly ["Tab", "Enter", "Escape", "ArrowUp", "ArrowDown", "Home", "End"];
            readonly focus: "activeDescendant";
            readonly dismiss: readonly ["selection", "escape", "outside", "blur"];
        };
        readonly native: {
            readonly roles: readonly ["button", "text", "dialog", "radio"];
            readonly states: readonly ["disabled", "checked", "busy", "expanded"];
            readonly actions: readonly ["focus", "setText", "activate", "dismiss"];
            readonly dismiss: readonly ["selection", "back", "outside"];
        };
        readonly scenarios: readonly ["selected-key-and-input-value-are-independent", "input-focus-and-active-option-are-distinct", "input-controls-the-mounted-listbox", "active-descendant-references-a-mounted-option", "active-option-scrolls-into-view", "ime-composition-does-not-prematurely-filter-or-commit", "escape-restores-the-committed-label", "query-edit-never-commits-a-stale-selection", "external-results-do-not-implicitly-commit", "committed-item-survives-transient-result-pages", "stale-external-results-do-not-replace-current-query", "loading-more-preserves-options-and-active-descendant", "empty-error-and-loading-are-announced", "custom-values-are-rejected-without-an-explicit-policy", "selection-state-updates-before-commit-event-and-close-request", "options-have-no-nested-interactive-descendants"];
    };
    readonly toast: {
        readonly controlled: readonly [];
        readonly inputs: readonly ["descriptor", "queueSnapshot", "visibleSnapshot"];
        readonly events: readonly ["onAction", "onPress", "onDismiss"];
        readonly configuration: {
            readonly priority: readonly ["normal", "high"];
            readonly duplicatePolicy: readonly ["update", "ignore"];
            readonly timerUpdatePolicy: readonly ["preserve", "restart"];
            readonly overflowPolicy: readonly ["discard-oldest", "discard-newest"];
        };
        readonly defaults: {
            readonly durationMs: 3000;
            readonly actionDurationMs: 10000;
            readonly minimumDurationMs: 3000;
            readonly priority: "normal";
            readonly dismissOnAction: true;
            readonly maxVisible: 1;
            readonly maxQueued: 20;
            readonly duplicatePolicy: "update";
            readonly timerUpdatePolicy: "preserve";
            readonly overflowPolicy: "discard-oldest";
        };
        readonly stateAxes: {
            readonly value: readonly ["open"];
            readonly content: readonly ["idle"];
        };
        readonly web: {
            readonly roles: readonly ["region", "status", "alert", "button"];
            readonly keyboard: readonly ["Tab", "Enter", "Space", "Escape", "F8"];
            readonly focus: "native";
            readonly dismiss: readonly ["timeout", "action", "press", "close-action", "escape", "swipe", "programmatic"];
        };
        readonly native: {
            readonly roles: readonly ["alert", "button"];
            readonly states: readonly [];
            readonly actions: readonly ["announce", "activate", "dismiss"];
            readonly dismiss: readonly ["timeout", "action", "press", "close-action", "swipe", "programmatic"];
        };
        readonly scenarios: readonly ["stable-id-duplicate-updates-in-place-without-reordering", "bounded-queue-promotes-items-in-fifo-order", "queued-time-never-consumes-auto-dismiss-duration", "visible-timer-pauses-for-pointer-focus-window-and-gesture", "actionable-toast-stays-ten-seconds-unless-duration-is-explicit", "persistent-toast-without-progress-gives-way-to-a-queued-one-after-three-seconds", "auto-dismiss-duration-is-never-shorter-than-three-seconds", "action-and-dismiss-callbacks-run-exactly-once", "card-press-runs-once-before-dismiss-and-excludes-action-close-and-swipe", "programmatic-close-reports-its-own-dismiss-reason", "normal-and-high-announcements-use-the-visible-copy-or-explicit-override", "tone-is-always-paired-with-a-non-color-mark", "web-hotkey-focuses-the-labelled-viewport-and-last-close-restores-focus", "exit-completes-once-with-and-without-reduced-motion", "provider-teardown-interrupts-every-session-without-leaking-a-timer"];
    };
    readonly loadMore: {
        readonly controlled: readonly [];
        readonly inputs: readonly ["state", "labels"];
        readonly events: readonly ["onLoadMore"];
        readonly configuration: {
            readonly mode: readonly ["automatic", "manual"];
        };
        readonly defaults: {
            readonly mode: "automatic";
        };
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "busy"];
            readonly content: readonly ["idle", "loadingMore", "error", "complete"];
        };
        readonly web: {
            readonly roles: readonly ["status", "alert", "button"];
            readonly keyboard: readonly ["Tab", "Enter", "Space"];
            readonly focus: "native";
        };
        readonly native: {
            readonly roles: readonly ["progressbar", "alert", "button"];
            readonly states: readonly ["busy", "disabled"];
            readonly actions: readonly ["activate"];
        };
        readonly scenarios: readonly ["existing-items-remain-mounted-in-every-footer-state", "automatic-viewport-request-has-an-accessible-manual-fallback", "one-request-is-in-flight-per-controller", "same-request-key-is-never-issued-twice-concurrently", "loading-and-complete-states-block-new-requests", "error-state-retries-only-with-retry-reason", "loading-status-and-error-alert-announce-once", "retry-and-manual-targets-are-at-least-forty-four-units"];
    };
    readonly tooltip: {
        readonly controlled: readonly ["open", "defaultOpen", "onOpenChange"];
        readonly inputs: readonly ["content"];
        readonly configuration: {
            readonly placement: readonly ["top", "bottom", "start", "end"];
            readonly align: readonly ["start", "center", "end"];
        };
        readonly defaults: {
            readonly pointerOpenDelayMs: 500;
            readonly focusOpenDelayMs: 0;
            readonly skipDelayMs: 300;
            readonly hoverable: true;
            readonly touchHover: false;
            readonly oneVisiblePerProvider: true;
        };
        readonly stateAxes: {
            readonly interaction: readonly ["idle", "hover", "focusVisible"];
            readonly value: readonly ["open"];
        };
        readonly web: {
            readonly roles: readonly ["tooltip"];
            readonly keyboard: readonly ["Tab", "Escape"];
            readonly focus: "none";
            readonly dismiss: readonly ["escape", "blur"];
        };
        readonly native: {
            readonly roles: readonly [];
            readonly states: readonly [];
            readonly actions: readonly [];
        };
        readonly scenarios: readonly ["plain-localized-copy-never-contains-interaction", "keyboard-focus-opens-immediately-and-pointer-respects-delay", "recent-sibling-tooltip-uses-skip-delay", "one-tooltip-is-visible-per-provider", "trigger-content-hover-and-pointer-corridor-keep-open", "escape-dismisses-and-suppresses-reopen-until-input-reset", "blur-or-pointer-leave-closes-only-after-all-active-inputs-end", "trigger-activation-closes-without-cancelling-trigger-action", "trigger-keeps-focus-and-tooltip-has-no-tab-stop", "existing-aria-describedby-is-preserved", "touch-pointer-hover-is-ignored", "controlled-close-rejection-never-exposes-two-tooltips", "timer-and-global-listener-cleanup-on-unmount", "reduced-motion-exit-completes-exactly-once"];
    };
    readonly anchor: {
        readonly controlled: readonly [];
        readonly inputs: readonly ["items", "offset", "container", "historyMode"];
        readonly stateAxes: {};
        readonly web: {
            readonly roles: readonly ["navigation", "list", "listitem", "link"];
            readonly keyboard: readonly ["Tab", "Enter"];
            readonly focus: "native";
        };
        readonly native: {
            readonly roles: readonly [];
            readonly states: readonly [];
            readonly actions: readonly [];
        };
        readonly scenarios: readonly ["scroll-position-selects-one-current-location", "activation-focuses-target-and-preserves-offset", "reduced-motion-jumps-instantly", "browser-history-restores-a-section", "missing-targets-are-not-current"];
    };
    readonly agreement: {
        readonly controlled: readonly ["checkedIds", "defaultCheckedIds", "onCheckedIdsChange"];
        readonly inputs: readonly ["items", "allLabel", "accessibilityLabel", "disabled"];
        readonly events: readonly ["onDetail"];
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "disabled"];
            readonly value: readonly ["unchecked", "checked", "mixed"];
        };
        readonly web: {
            readonly roles: readonly ["group", "checkbox", "link", "button"];
            readonly keyboard: readonly ["Tab", "Space", "Enter"];
            readonly focus: "native";
        };
        readonly native: {
            readonly roles: readonly ["checkbox", "link", "button"];
            readonly states: readonly ["checked", "disabled"];
            readonly actions: readonly ["toggle", "toggleAll", "openDetail"];
        };
        readonly scenarios: readonly ["all-agree-is-derived-from-the-items-never-stored-as-its-own-value", "checking-all-checks-every-enabled-item-and-leaves-disabled-ones-untouched", "required-items-alone-decide-whether-the-product-may-submit", "a-required-item-can-never-be-disabled-the-descriptor-is-rejected", "every-item-may-open-its-full-text-and-that-control-is-a-separate-tab-stop", "the-detail-control-never-toggles-the-agreement-it-only-opens-the-text", "optional-items-never-block-submission-and-are-announced-as-optional", "removing-an-item-drops-its-consent-instead-of-keeping-an-orphan-id"];
    };
    readonly top: {
        readonly controlled: readonly [];
        readonly inputs: readonly ["title", "eyebrow", "description", "size", "headingLevel", "titleLineBreaks"];
        readonly stateAxes: {};
        readonly web: {
            readonly roles: readonly ["heading"];
            readonly keyboard: readonly [];
            readonly focus: "none";
        };
        readonly native: {
            readonly roles: readonly ["header"];
            readonly states: readonly [];
            readonly actions: readonly [];
        };
        readonly scenarios: readonly ["the-title-is-a-real-heading-element-at-the-declared-level-not-styled-text", "top-is-body-content-that-scrolls-away-while-topbar-is-fixed-chrome", "description-wraps-instead-of-truncating-so-large-text-never-hides-the-question", "preserved-title-line-breaks-change-only-the-drawing-and-the-heading-name-stays-one-sentence", "a-trailing-action-shares-the-title-row-and-drops-below-it-when-space-runs-out", "eyebrow-never-carries-information-the-title-does-not-repeat-in-some-form"];
    };
    readonly authProviderButton: {
        readonly controlled: readonly [];
        readonly inputs: readonly ["provider", "label", "busy", "disabled", "size"];
        readonly events: readonly ["onPress"];
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "disabled", "busy"];
            readonly interaction: readonly ["idle", "hover", "focusVisible", "pressed"];
        };
        readonly web: {
            readonly roles: readonly ["button"];
            readonly keyboard: readonly ["Enter", "Space"];
            readonly focus: "native";
        };
        readonly native: {
            readonly roles: readonly ["button"];
            readonly states: readonly ["disabled", "busy"];
            readonly actions: readonly ["press"];
        };
        readonly scenarios: readonly ["provider-colors-come-from-the-provider-guideline-and-the-theme-never-recolors-them", "the-theme-only-picks-between-the-providers-own-light-and-dark-variants", "the-logo-asset-is-a-product-supplied-slot-never-bundled-by-the-design-system", "the-label-is-product-copy-because-the-required-wording-differs-per-provider-and-language", "height-radius-and-touch-target-stay-hjm-so-a-stack-of-providers-lines-up", "busy-keeps-the-label-and-the-button-width-instead-of-collapsing-to-a-spinner", "the-focus-ring-is-drawn-outside-the-brand-fill-so-it-survives-every-provider-color"];
    };
    readonly authScreen: {
        readonly controlled: readonly [];
        readonly inputs: readonly ["density", "arrangement", "hasFooter"];
        readonly events: readonly [];
        readonly stateAxes: {};
        readonly web: {
            readonly roles: readonly ["main"];
            readonly keyboard: readonly [];
            readonly focus: "none";
        };
        readonly native: {
            readonly roles: readonly [];
            readonly states: readonly [];
            readonly actions: readonly [];
        };
        readonly scenarios: readonly ["the-hero-and-the-main-action-stay-one-vertically-centred-block", "the-footer-sits-at-the-bottom-and-never-overlaps-the-main-action", "content-taller-than-the-viewport-scrolls-instead-of-pushing-the-footer-off-screen", "the-product-owns-every-string-and-the-mark-asset-while-the-layout-stays-here", "provider-button-height-comes-from-the-provider-contract-not-from-this-one", "compact-density-shrinks-gaps-without-changing-the-two-region-structure", "policy-links-in-the-footer-keep-the-minimum-touch-target", "the-hero-title-uses-the-recipe-title-step-not-a-display-heading", "policy-links-are-separated-by-one-recipe-gap-and-a-dot-while-the-touch-area-stays-invisible", "the-question-arrangement-starts-the-title-at-the-top-and-pins-the-actions-to-the-bottom", "question-actions-stay-above-the-keyboard-while-the-body-scrolls"];
    };
    readonly heading: {
        readonly controlled: readonly [];
        readonly inputs: readonly ["level", "semanticLevel"];
        readonly stateAxes: {};
        readonly web: {
            readonly roles: readonly ["heading"];
            readonly keyboard: readonly [];
            readonly focus: "none";
        };
        readonly native: {
            readonly roles: readonly ["header"];
            readonly states: readonly [];
            readonly actions: readonly [];
        };
        readonly scenarios: readonly ["visual-size-and-document-level-are-separate-axes-that-may-disagree-on-purpose", "the-element-is-a-real-heading-so-the-rotor-and-skip-links-find-it", "no-new-type-sizes-are-introduced-the-existing-heading-scale-is-what-is-exposed", "heading-owns-no-surrounding-layout-the-block-that-contains-it-does"];
    };
    readonly toggleGroup: {
        readonly controlled: readonly ["pressedIds", "defaultPressedIds", "onPressedIdsChange"];
        readonly inputs: readonly ["items", "accessibilityLabel", "size"];
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "disabled"];
            readonly value: readonly ["pressed", "unpressed"];
        };
        readonly web: {
            readonly roles: readonly ["group", "button"];
            readonly keyboard: readonly ["Tab", "Enter", "Space"];
            readonly focus: "native";
        };
        readonly native: {
            readonly roles: readonly ["button"];
            readonly states: readonly ["selected", "disabled"];
            readonly actions: readonly ["toggle"];
        };
        readonly scenarios: readonly ["several-items-can-be-pressed-at-once-and-none-is-a-valid-state", "pressed-state-rides-on-aria-pressed-not-on-color-alone", "a-disabled-item-never-toggles-and-never-enters-the-pressed-set", "removing-an-item-drops-its-pressed-state-instead-of-keeping-an-orphan-id", "single-choice-belongs-to-segmented-control-this-contract-never-adds-a-single-mode", "the-group-carries-its-own-accessible-name-separate-from-each-buttons-name"];
    };
    readonly tagsInput: {
        readonly controlled: readonly ["tags", "defaultTags", "onTagsChange"];
        readonly inputs: readonly ["policy", "commitKeys", "label", "removeLabel"];
        readonly events: readonly ["onReject", "onDraftChange"];
        readonly defaults: {
            readonly backspaceRemovesLastTag: false;
        };
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "disabled"];
            readonly value: readonly ["empty", "filled"];
            readonly validation: readonly ["valid", "invalid"];
        };
        readonly web: {
            readonly roles: readonly ["combobox", "listbox", "option", "button", "list", "listitem"];
            readonly keyboard: readonly ["Enter", "Backspace", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Escape", "Tab"];
            readonly focus: "native";
        };
        readonly native: {
            readonly roles: readonly ["button"];
            readonly states: readonly ["disabled"];
            readonly actions: readonly ["commit", "remove"];
        };
        readonly scenarios: readonly ["enter-commits-the-trimmed-value-and-clears-the-input", "an-empty-or-whitespace-only-value-is-never-committed", "a-duplicate-clears-the-draft-because-the-tag-is-already-there", "pressing-the-tag-text-never-removes-it", "duplicates-are-rejected-by-default-and-the-reason-is-reported-not-swallowed", "backspace-in-an-empty-input-selects-the-last-tag-before-a-second-press-removes-it", "every-tag-carries-its-own-remove-control-with-a-localized-name", "the-policy-judges-and-the-product-writes-the-sentence-the-user-reads", "a-candidate-list-lives-in-this-field-because-the-value-shape-is-this-fields-not-comboboxs", "enter-commits-the-active-candidate-when-one-is-highlighted-and-the-typed-text-otherwise", "candidate-filtering-belongs-to-the-product-the-contract-only-commits-the-choice"];
    };
    readonly skipNav: {
        readonly controlled: readonly [];
        readonly inputs: readonly ["targetId", "label"];
        readonly stateAxes: {
            readonly interaction: readonly ["idle", "focusVisible"];
        };
        readonly web: {
            readonly roles: readonly ["link"];
            readonly keyboard: readonly ["Tab", "Enter"];
            readonly focus: "native";
        };
        readonly native: {
            readonly roles: readonly [];
            readonly states: readonly [];
            readonly actions: readonly [];
        };
        readonly scenarios: readonly ["hidden-until-focused-and-always-visible-once-focused", "it-is-the-first-tab-stop-on-the-page-or-it-solves-nothing", "activating-it-moves-focus-into-the-target-not-only-the-scroll-position", "a-target-id-written-with-a-leading-hash-is-rejected-instead-of-silently-doubled"];
    };
    readonly bottomInfo: {
        readonly controlled: readonly [];
        readonly inputs: readonly ["items", "tone"];
        readonly stateAxes: {};
        readonly web: {
            readonly roles: readonly ["list", "listitem"];
            readonly keyboard: readonly [];
            readonly focus: "none";
        };
        readonly native: {
            readonly roles: readonly [];
            readonly states: readonly [];
            readonly actions: readonly [];
        };
        readonly scenarios: readonly ["it-states-a-standing-condition-not-a-state-change-so-it-has-no-tone-of-alarm", "a-single-line-renders-without-a-list-marker-and-several-lines-render-as-a-list", "the-text-wraps-and-is-never-truncated-because-it-is-usually-a-legal-notice", "links-inside-the-copy-belong-to-the-product-not-to-this-contract"];
    };
    readonly sidebar: {
        readonly controlled: readonly ["collapsed", "defaultCollapsed", "onCollapsedChange"];
        readonly inputs: readonly ["groups", "currentId", "accessibilityLabel", "size"];
        readonly events: readonly ["onNavigate"];
        readonly defaults: {
            readonly collapsed: false;
            readonly size: "regular";
        };
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "disabled"];
            readonly value: readonly ["selected"];
            readonly interaction: readonly ["idle", "hover", "focusVisible", "pressed"];
        };
        readonly web: {
            readonly roles: readonly ["navigation", "list", "listitem", "link", "button"];
            readonly keyboard: readonly ["Tab", "Enter"];
            readonly focus: "native";
        };
        readonly native: {
            readonly roles: readonly [];
            readonly states: readonly [];
            readonly actions: readonly [];
        };
        readonly scenarios: readonly ["the-current-item-is-announced-with-aria-current-not-only-painted", "collapsing-hides-labels-but-keeps-every-item-and-its-accessible-name", "groups-are-real-list-groupings-with-their-own-label-not-visual-dividers-only", "an-item-badge-stays-visible-while-collapsed-because-it-is-the-reason-to-look", "bottom-navigation-owns-the-three-to-five-destination-mobile-case-this-contract-never-adds-it", "layout-owns-where-the-sidebar-sits-this-contract-owns-what-is-inside-it", "a-router-adapter-draws-the-item-anchor-while-hjm-keeps-current-disabled-and-collapsed-names"];
    };
    readonly nativePlatform: {
        readonly controlled: readonly [];
        readonly inputs: readonly ["keyboardHeight", "safeAreaBottom", "hapticsEnabled"];
        readonly events: readonly ["onKeyboardInsetChange"];
        readonly defaults: {
            readonly offset: 12;
        };
        readonly configuration: {
            readonly behavior: readonly ["padding", "height", "position"];
            readonly intent: readonly ["selection", "success", "warning", "error"];
        };
        readonly stateAxes: {
            readonly content: readonly ["idle", "loading"];
        };
        readonly web: {
            readonly roles: readonly [];
            readonly keyboard: readonly [];
            readonly focus: "none";
        };
        readonly native: {
            readonly roles: readonly [];
            readonly states: readonly [];
            readonly actions: readonly [];
        };
        readonly scenarios: readonly ["ios-uses-padding-and-android-uses-height-because-the-platforms-resize-differently", "the-safe-area-inset-is-counted-once-never-added-on-top-of-the-keyboard", "a-closed-keyboard-leaves-exactly-the-safe-area-inset-behind", "haptics-are-named-by-meaning-not-by-strength-so-one-app-stays-consistent", "a-change-the-user-did-not-start-never-vibrates", "reduce-motion-does-not-silence-haptics-they-are-different-settings", "the-design-system-never-bundles-a-native-haptics-module-the-product-plays-it"];
    };
    readonly dateRange: {
        readonly controlled: readonly ["value", "defaultValue", "onValueChange", "expanded", "defaultExpanded", "onExpandedChange"];
        readonly inputs: readonly ["grid", "monthLabel", "hoveredDate"];
        readonly stateAxes: {
            readonly value: readonly ["empty", "selecting", "complete", "expanded"];
            readonly availability: readonly ["enabled", "disabled"];
        };
        readonly web: {
            readonly roles: readonly ["grid", "gridcell", "button"];
            readonly keyboard: readonly ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End", "Enter", "Space"];
            readonly focus: "roving";
        };
        readonly native: {
            readonly roles: readonly ["button"];
            readonly states: readonly ["selected", "disabled", "expanded"];
            readonly actions: readonly ["select", "activate"];
        };
        readonly scenarios: readonly ["a-click-on-a-complete-range-starts-a-new-one-instead-of-guessing-which-end-to-move", "picking-an-earlier-date-while-selecting-swaps-the-two-instead-of-rejecting-it", "the-selecting-state-is-start-without-end-not-a-separate-flag", "a-hovered-date-previews-the-end-through-the-same-cell-state-function", "an-end-without-a-start-is-rejected-by-validation-not-rendered-as-something", "calendar-keeps-single-selection-this-module-never-adds-a-mode-axis-to-it", "the-range-is-one-band-between-two-filled-edges-and-a-one-day-range-has-no-band", "the-summary-marks-the-edge-being-picked-and-nothing-once-complete", "a-preset-ends-today-and-is-selected-only-while-the-value-equals-it", "a-collapsible-picker-starts-folded-and-folds-again-after-a-preset-or-a-completing-date", "collapsing-hides-only-the-grid-presets-stay-visible", "the-all-preset-is-the-empty-range", "the-summary-is-the-toggle-and-reports-its-expanded-state"];
    };
    readonly textFormat: {
        readonly controlled: readonly [];
        readonly inputs: readonly ["kind"];
        readonly configuration: {
            readonly kind: readonly ["kbd", "code", "quote"];
        };
        readonly stateAxes: {};
        readonly web: {
            readonly roles: readonly [];
            readonly keyboard: readonly [];
            readonly focus: "none";
        };
        readonly native: {
            readonly roles: readonly [];
            readonly states: readonly [];
            readonly actions: readonly [];
        };
        readonly scenarios: readonly ["each-kind-emits-its-own-html-element-so-assistive-technology-reads-it-as-what-it-is", "these-are-elements-not-text-sizes-which-is-why-they-are-not-a-text-variant", "a-key-name-is-product-copy-because-the-same-key-is-called-different-things-per-platform"];
    };
    readonly collapsible: {
        readonly controlled: readonly ["open", "defaultOpen", "onOpenChange"];
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "disabled"];
            readonly value: readonly ["open", "closed"];
        };
        readonly web: {
            readonly roles: readonly ["button", "region"];
            readonly keyboard: readonly ["Enter", "Space"];
            readonly focus: "native";
        };
        readonly native: {
            readonly roles: readonly ["button"];
            readonly states: readonly ["expanded", "disabled"];
            readonly actions: readonly ["toggle"];
        };
        readonly scenarios: readonly ["the-trigger-reports-aria-expanded-and-points-at-the-region-it-controls", "closed-content-is-removed-from-the-accessibility-tree-not-only-hidden-visually", "one-disclosure-has-no-neighbours-so-there-is-no-group-keyboard-model-here", "accordion-keeps-the-multi-item-case-including-the-one-open-at-a-time-policy"];
    };
    readonly asset: {
        readonly controlled: readonly [];
        readonly inputs: readonly ["kind", "size", "shape", "decorative", "accessibilityLabel"];
        readonly configuration: {
            readonly kind: readonly ["icon", "image", "lottie", "video"];
            readonly shape: readonly ["square", "rounded", "circle"];
            readonly size: readonly ["small", "medium", "large", "xlarge"];
        };
        readonly stateAxes: {
            readonly availability: readonly ["enabled"];
        };
        readonly web: {
            readonly roles: readonly ["img", "presentation"];
            readonly keyboard: readonly [];
            readonly focus: "none";
        };
        readonly native: {
            readonly roles: readonly ["image"];
            readonly states: readonly [];
            readonly actions: readonly [];
        };
        readonly scenarios: readonly ["one-frame-rule-covers-icon-image-lottie-and-video-so-a-mixed-row-lines-up", "the-package-never-depends-on-a-player-the-media-arrives-as-a-slot", "a-meaningful-asset-without-a-name-is-rejected-instead-of-silently-decorative", "reduced-motion-freezes-the-frame-rather-than-removing-the-asset", "an-accessory-sits-on-the-frames-outer-corner-and-never-covers-the-media"];
    };
    readonly menubar: {
        readonly controlled: readonly ["openMenuId", "defaultOpenMenuId", "onOpenMenuIdChange"];
        readonly inputs: readonly ["menus", "accessibilityLabel"];
        readonly events: readonly ["onAction"];
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "disabled"];
            readonly value: readonly ["open", "closed"];
            readonly interaction: readonly ["idle", "hover", "focusVisible"];
        };
        readonly web: {
            readonly roles: readonly ["menubar", "menuitem", "menu"];
            readonly keyboard: readonly ["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp", "Home", "End", "Enter", "Space", "Escape", "Typeahead"];
            readonly focus: "roving";
            readonly dismiss: readonly ["escape", "outside"];
        };
        readonly native: {
            readonly roles: readonly [];
            readonly states: readonly [];
            readonly actions: readonly [];
        };
        readonly scenarios: readonly ["left-and-right-move-between-menus-while-one-is-open-instead-of-closing-and-reopening", "exactly-one-menu-is-open-at-a-time-which-three-independent-menus-cannot-guarantee", "disabled-menus-are-skipped-by-navigation-and-cycling-is-shorter-than-stopping-at-the-end", "the-bar-is-a-single-tab-stop-with-roving-focus-not-one-stop-per-menu", "activating-an-item-runs-an-action-and-leaves-nothing-selected-unlike-tabs"];
    };
    readonly contextMenu: {
        readonly controlled: readonly ["open", "defaultOpen", "onOpenChange"];
        readonly inputs: readonly ["items", "sections", "accessibilityLabel", "title"];
        readonly events: readonly ["onAction"];
        readonly configuration: {
            readonly openReason: readonly ["pointer", "keyboard", "longPress"];
        };
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "disabled"];
            readonly interaction: readonly ["idle", "hover", "focusVisible"];
        };
        readonly web: {
            readonly roles: readonly ["menu", "menuitem"];
            readonly keyboard: readonly ["ArrowUp", "ArrowDown", "Home", "End", "Enter", "Space", "Escape", "Typeahead"];
            readonly focus: "activeDescendant";
            readonly dismiss: readonly ["escape", "outside"];
        };
        readonly native: {
            readonly roles: readonly [];
            readonly states: readonly [];
            readonly actions: readonly [];
        };
        readonly scenarios: readonly ["a-keyboard-user-can-open-it-or-the-feature-does-not-exist-without-a-mouse", "keyboard-opening-anchors-to-the-focused-elements-box-not-to-the-viewport-origin", "the-item-vocabulary-is-menus-own-there-is-no-second-item-type", "the-browser-context-menu-is-replaced-only-where-the-product-owns-the-surface", "closing-returns-focus-to-the-element-the-menu-was-opened-from", "a-title-names-the-held-thing-and-is-neither-focusable-nor-an-action"];
    };
    readonly breadcrumb: {
        readonly controlled: readonly [];
        readonly inputs: readonly ["items"];
        readonly stateAxes: {};
        readonly web: {
            readonly roles: readonly ["navigation", "list", "listitem", "link"];
            readonly keyboard: readonly ["Tab", "Enter"];
            readonly focus: "native";
        };
        readonly native: {
            readonly roles: readonly [];
            readonly states: readonly [];
            readonly actions: readonly [];
        };
        readonly scenarios: readonly ["only-the-last-item-is-current-and-has-no-destination", "every-ancestor-item-reuses-the-link-destination-contract", "current-item-is-marked-aria-current-page-and-is-not-a-tab-stop", "separators-are-decorative-and-excluded-from-the-accessibility-tree", "duplicate-or-empty-item-identity-is-rejected-before-render", "no-automatic-truncation-collapses-items"];
    };
    readonly calendar: {
        readonly controlled: readonly ["selectedDate", "defaultSelectedDate", "onSelectionChange", "focusedMonth", "defaultFocusedMonth", "onFocusedMonthChange"];
        readonly inputs: readonly ["grid", "monthLabel"];
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "disabled"];
            readonly value: readonly ["selected"];
        };
        readonly web: {
            readonly roles: readonly ["grid", "row", "gridcell", "button"];
            readonly keyboard: readonly ["Tab", "Enter", "Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"];
            readonly focus: "roving";
        };
        readonly native: {
            readonly roles: readonly ["button"];
            readonly states: readonly ["disabled", "selected"];
            readonly actions: readonly ["activate"];
        };
        readonly scenarios: readonly ["today-and-selected-are-independent-and-both-non-color-marked", "disabled-dates-remain-focusable-but-never-activate", "arrow-keys-move-by-day-and-week-inside-the-visible-month-page", "home-and-end-move-to-the-first-and-last-dated-cell-of-the-focused-row", "moving-past-the-visible-grid-edge-requests-a-month-change-instead-of-wrapping", "filler-cells-carry-no-accessible-name-and-are-hidden-from-assistive-tech", "every-dated-cell-accessible-name-is-composed-by-the-product", "changing-the-focused-month-never-changes-or-clears-the-selection", "range-selection-is-not-part-of-the-contract"];
    };
    readonly carousel: {
        readonly controlled: readonly ["currentKey", "defaultCurrentKey", "onCurrentKeyChange"];
        readonly inputs: readonly ["autoplay", "reducedMotion", "dragged"];
        readonly defaults: {
            readonly autoplay: false;
        };
        readonly stateAxes: {
            readonly interaction: readonly ["idle", "dragged"];
            readonly value: readonly ["selected"];
        };
        readonly web: {
            readonly roles: readonly ["region", "group"];
            readonly keyboard: readonly ["Tab", "Enter", "Space", "ArrowLeft", "ArrowRight"];
            readonly focus: "native";
        };
        readonly native: {
            readonly roles: readonly ["adjustable"];
            readonly states: readonly ["selected"];
            readonly actions: readonly ["increment", "decrement"];
        };
        readonly scenarios: readonly ["current-position-is-announced-with-a-readable-name-not-dots-alone", "inactive-slide-content-is-excluded-from-focus-and-the-accessibility-tree", "previous-next-and-dot-controls-stay-in-tab-order-regardless-of-current-slide", "arrow-keys-move-one-slide-on-web-and-a-touch-swipe-moves-one-slide-on-both", "boundary-slides-clamp-instead-of-wrapping-because-loop-is-out-of-scope", "autoplay-is-opt-in-and-off-by-default", "autoplay-never-runs-when-reduced-motion-is-active", "autoplay-pauses-on-hover-focus-or-drag-and-does-not-announce-automatic-transitions"];
    };
    readonly commandPalette: {
        readonly controlled: readonly ["open", "defaultOpen", "onOpenChange", "inputValue", "defaultInputValue", "onInputValueChange"];
        readonly inputs: readonly ["queryValue", "resultQuery", "asyncState", "accessibilityLabel", "searchPlaceholder"];
        readonly events: readonly ["onActivate", "onActivateAfterDismiss"];
        readonly stateAxes: {
            readonly value: readonly ["open"];
            readonly content: readonly ["idle", "loading", "loadingMore", "empty", "error"];
        };
        readonly web: {
            readonly roles: readonly ["dialog", "listbox", "option"];
            readonly keyboard: readonly ["Tab", "Enter", "Escape", "ArrowUp", "ArrowDown"];
            readonly focus: "trap";
            readonly dismiss: readonly ["escape", "outside", "action"];
        };
        readonly native: {
            readonly roles: readonly [];
            readonly states: readonly [];
            readonly actions: readonly [];
        };
        readonly scenarios: readonly ["activating-a-result-always-closes-the-palette-regardless-of-dismiss-policy", "escape-and-outside-close-without-running-any-command", "sections-merge-recents-static-commands-and-search-results-without-a-new-data-model", "keyboard-navigation-and-typeahead-reuse-the-shared-collection-helpers-unchanged", "local-vs-external-filtering-reuses-comboboxcollectionstate-staleness-guard-unchanged", "empty-result-state-is-announced-once-not-per-section", "no-global-shortcut-binding-is-owned-here-the-product-decides-the-trigger-key", "activate-after-dismiss-lets-a-command-open-the-next-overlay-only-once-exit-completes"];
    };
    readonly floatingActionButton: {
        readonly controlled: readonly [];
        readonly inputs: readonly ["label", "icon", "layoutMode", "scrollSignal", "safeAreaInset"];
        readonly events: readonly ["onPress"];
        readonly stateAxes: {
            readonly interaction: readonly ["idle", "hover", "pressed", "focusVisible"];
        };
        readonly web: {
            readonly roles: readonly ["button"];
            readonly keyboard: readonly ["Tab", "Enter", "Space"];
            readonly focus: "native";
        };
        readonly native: {
            readonly roles: readonly ["button"];
            readonly states: readonly [];
            readonly actions: readonly ["activate"];
        };
        readonly scenarios: readonly ["collapses-on-scroll-away-from-start-without-losing-the-44-unit-target", "expands-on-scroll-toward-start", "idle-scroll-signal-does-not-change-the-current-mode", "accessible-name-is-the-full-label-in-both-layout-modes", "content-clearance-accounts-for-the-safe-area-inset-additively", "root-sits-after-scrollable-content-in-reading-and-tab-order", "reduced-motion-switches-instantly-without-a-shape-tween"];
    };
    readonly transferList: {
        readonly controlled: readonly ["targetKeys", "defaultTargetKeys", "onTargetKeysChange"];
        readonly inputs: readonly ["items"];
        readonly events: readonly ["onMove"];
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "disabled"];
            readonly value: readonly ["empty", "filled", "selected", "mixed"];
        };
        readonly web: {
            readonly roles: readonly ["group", "listbox", "option", "checkbox", "button"];
            readonly keyboard: readonly ["Tab", "Space", "Enter", "ArrowUp", "ArrowDown", "Home", "End"];
            readonly focus: "roving";
        };
        readonly native: {
            readonly roles: readonly ["list", "checkbox", "button"];
            readonly states: readonly ["disabled", "selected", "checked"];
            readonly actions: readonly ["toggle", "toggleSelectAll", "moveSelection", "moveItem"];
        };
        readonly scenarios: readonly ["moving-is-reachable-entirely-by-keyboard-select-with-space-then-activate-the-move-button", "moving-a-single-focused-row-does-not-require-first-opening-multi-select", "focus-after-a-move-lands-on-the-item-that-slid-into-the-removed-rows-position", "focus-after-emptying-a-panel-falls-back-to-its-empty-state-never-lost-to-the-document", "every-move-emits-which-ids-moved-so-the-product-can-announce-a-formatted-sentence", "disabled-items-are-never-selectable-and-never-move", "moved-items-are-cleared-from-the-origin-panels-selection-and-left-unselected-at-the-destination", "select-all-in-a-panel-excludes-disabled-items-from-both-the-denominator-and-the-count", "an-item-with-nothing-selected-in-its-panel-still-supports-direct-single-item-move", "search-and-pagination-inside-a-panel-are-product-composition-not-this-contract"];
    };
    readonly dataTable: {
        readonly controlled: readonly ["selection"];
        readonly inputs: readonly ["columns", "rows", "sortState", "asyncState"];
        readonly events: readonly ["onSortChange"];
        readonly configuration: {
            readonly sortCycle: readonly ["two-state", "three-state"];
        };
        readonly defaults: {
            readonly sortCycle: "three-state";
        };
        readonly stateAxes: {
            readonly value: readonly ["selected"];
            readonly content: readonly ["idle", "loading", "loadingMore", "empty", "error"];
        };
        readonly web: {
            readonly roles: readonly ["table", "row", "columnheader", "cell", "button", "checkbox", "radio"];
            readonly keyboard: readonly ["Tab", "Enter", "Space"];
            readonly focus: "native";
        };
        readonly native: {
            readonly roles: readonly ["button", "header"];
            readonly states: readonly ["selected"];
            readonly actions: readonly ["activate"];
        };
        readonly scenarios: readonly ["sort-desc-first-columns-start-descending-and-cycle-back", "missing-values-sink-to-the-bottom-in-both-directions", "pinned-start-columns-stay-visible-while-the-rest-scrolls", "row-selection-reuses-the-shared-collection-selection-model-unchanged", "select-all-reuses-the-shared-tri-state-checkbox-value", "async-state-reuses-the-shared-collection-async-state-unchanged", "sortable-header-is-a-button-inside-the-columnheader-not-the-header-itself", "sort-direction-values-pass-through-to-aria-sort-without-translation", "disabled-rows-are-excluded-from-select-all-accounting", "pagination-or-load-more-is-composed-beneath-the-table-not-owned-by-it", "row-expansion-is-not-owned-here-compose-the-disclosure-group-contract-per-row", "a-data-cell-exposes-at-most-one-focusable-control", "no-roving-tabindex-grid-navigation-is-implied", "header-groups-span-contiguous-leaf-columns-and-pad-ungrouped-columns", "row-groups-insert-a-section-label-before-their-rows", "cell-tone-and-heat-are-product-decided-semantic-emphasis", "percentile-rank-flips-for-lower-is-better-stats-and-ties-take-the-midpoint", "bounded-height-tables-keep-the-header-fixed-while-the-body-scrolls", "line-score-pads-to-nine-periods-and-extends-for-extra-periods", "matrix-diagonal-is-a-blank-self-cell", "comparison-bars-favor-the-better-side-even-when-lower-is-better"];
    };
    readonly chart: {
        readonly controlled: readonly ["focusIndex"];
        readonly inputs: readonly ["categories", "series", "kind", "orientation", "layout", "domain", "invert", "curve"];
        readonly events: readonly ["onFocusChange"];
        readonly configuration: {
            readonly curve: readonly ["linear", "monotone", "step"];
            readonly orientation: readonly ["vertical", "horizontal"];
            readonly layout: readonly ["grouped", "stacked"];
        };
        readonly defaults: {
            readonly curve: "linear";
            readonly orientation: "vertical";
            readonly layout: "grouped";
        };
        readonly stateAxes: {
            readonly value: readonly ["focused", "scrubbing"];
            readonly content: readonly ["idle", "empty"];
        };
        readonly web: {
            readonly roles: readonly ["img", "slider"];
            readonly keyboard: readonly ["ArrowLeft", "ArrowRight", "Home", "End"];
            readonly focus: "native";
        };
        readonly native: {
            readonly roles: readonly ["adjustable", "image"];
            readonly states: readonly [];
            readonly actions: readonly ["increment", "decrement"];
        };
        readonly scenarios: readonly ["missing-values-split-the-line-instead-of-drawing-zero", "bars-and-stacks-always-include-a-zero-baseline", "inverted-scale-puts-the-best-rank-on-top", "scrubbing-reports-the-focused-index-and-releasing-restores-the-latest", "the-focused-point-is-reachable-without-a-drag-via-adjustable-or-arrow-keys", "series-colors-come-from-the-product-or-the-dataviz-palette-never-status-colors", "brand-tone-paints-a-single-series-in-the-brand-ink-and-leaves-several-on-the-palette", "every-chart-exposes-a-product-formatted-text-alternative", "radar-axes-share-one-domain", "pie-slices-ignore-negative-and-missing-values"];
    };
    readonly tour: {
        readonly controlled: readonly ["open", "defaultOpen", "onOpenChange", "currentStepId", "defaultCurrentStepId", "onStepChange"];
        readonly inputs: readonly ["steps", "labels", "anchorId"];
        readonly events: readonly ["onClose"];
        readonly stateAxes: {
            readonly value: readonly ["open", "currentStep"];
        };
        readonly web: {
            readonly roles: readonly ["dialog"];
            readonly keyboard: readonly ["Tab", "Enter", "Escape", "ArrowLeft", "ArrowRight"];
            readonly focus: "trap";
            readonly dismiss: readonly ["escape", "close-action", "programmatic"];
        };
        readonly native: {
            readonly roles: readonly [];
            readonly states: readonly [];
            readonly actions: readonly [];
        };
        readonly scenarios: readonly ["focus-moves-to-the-step-card-on-every-step-change-not-the-anchor", "background-is-inert-while-a-tour-is-open", "escape-and-skip-always-exit-regardless-of-step", "outside-pointer-does-not-dismiss", "next-on-the-last-step-closes-with-reason-complete", "previous-on-the-first-step-is-a-no-op", "controlled-owner-programmatic-close-always-wins", "unmount-or-route-change-settles-as-interrupted-exactly-once", "reduced-motion-crossfades-the-card-without-traveling-between-anchors"];
    };
    readonly layout: {
        readonly controlled: readonly [];
        readonly inputs: readonly ["hasHeader", "hasFooter", "sidebar", "skipLinkLabel"];
        readonly configuration: {
            readonly "sidebar.mode": readonly ["persistent", "overlay"];
            readonly "sidebar.role": readonly ["navigation", "complementary"];
        };
        readonly stateAxes: {};
        readonly web: {
            readonly roles: readonly ["banner", "navigation", "complementary", "main", "contentinfo"];
            readonly keyboard: readonly ["Tab"];
            readonly focus: "native";
        };
        readonly native: {
            readonly roles: readonly [];
            readonly states: readonly [];
            readonly actions: readonly [];
        };
        readonly scenarios: readonly ["exactly-one-main-landmark-exists-per-layout", "web-skip-link-is-required-whenever-a-header-or-sidebar-precedes-main", "sidebar-role-navigation-or-complementary-is-chosen-independent-of-persistent-or-overlay-mode", "overlay-sidebar-reuses-sidepanel-open-state-and-dismiss-policy-unchanged", "header-and-footer-content-is-not-owned-here-compose-topbar-and-bottomnavigation", "skip-link-is-visually-hidden-until-keyboard-focus-reaches-it", "native-has-no-landmark-role-equivalent-translation-relies-on-order-and-accessibilityviewismodal"];
    };
    readonly otpField: {
        readonly controlled: readonly ["value", "defaultValue", "onValueChange"];
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "disabled", "readOnly", "busy"];
            readonly value: readonly ["empty", "filled"];
            readonly validation: readonly ["valid", "invalid"];
        };
        readonly web: {
            readonly roles: readonly ["textbox"];
            readonly keyboard: readonly ["Tab", "ArrowLeft", "ArrowRight", "Home", "End"];
            readonly focus: "native";
        };
        readonly native: {
            readonly roles: readonly ["text"];
            readonly states: readonly ["disabled", "busy"];
            readonly actions: readonly ["focus", "setText"];
        };
        readonly scenarios: readonly ["one-accessible-name-and-value-for-the-whole-field-never-per-slot-announcement", "one-tab-stop-native-text-editing-owns-typing-backspacing-and-paste", "paste-anywhere-in-the-value-is-sanitized-to-digits-and-clamped-to-length", "non-digit-characters-are-stripped-not-rejected-outright", "resolveOtpFieldValue-truncates-typed-or-pasted-overflow-instead-of-throwing", "a-too-long-committed-descriptor-still-throws-as-malformed-state", "alphanumeric-otp-is-out-of-scope-until-a-real-product-need-exists"];
    };
    readonly passwordField: {
        readonly controlled: readonly ["value", "defaultValue", "onValueChange", "revealed", "defaultRevealed", "onRevealedChange"];
        readonly inputs: readonly ["autofillHint"];
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "disabled", "readOnly"];
            readonly value: readonly ["empty", "filled"];
            readonly validation: readonly ["valid", "invalid"];
        };
        readonly web: {
            readonly roles: readonly ["textbox", "button"];
            readonly keyboard: readonly ["Tab", "Enter", "Space"];
            readonly focus: "native";
        };
        readonly native: {
            readonly roles: readonly ["text", "button"];
            readonly states: readonly ["disabled"];
            readonly actions: readonly ["focus", "setText", "toggleReveal"];
        };
        readonly scenarios: readonly ["toggle-never-changes-the-controlled-value", "toggle-and-value-are-independent-controlled-axes", "toggle-accessible-name-describes-the-action-not-the-current-state", "toggle-icon-mirrors-the-same-action-not-state-judgment", "toggle-is-its-own-tab-stop-after-the-field-like-searchfields-clear-button", "autofill-hint-is-a-required-product-decision-not-a-renderer-guess", "strength-meter-is-out-of-scope-product-policy"];
    };
    readonly splitter: {
        readonly controlled: readonly ["value", "defaultValue", "onValueChange"];
        readonly inputs: readonly ["min", "max", "step", "label", "valueText"];
        readonly stateAxes: {
            readonly interaction: readonly ["idle", "hover", "focusVisible", "pressed", "dragged"];
            readonly availability: readonly ["enabled", "disabled"];
        };
        readonly web: {
            readonly roles: readonly ["separator"];
            readonly keyboard: readonly ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"];
            readonly focus: "native";
        };
        readonly native: {
            readonly roles: readonly [];
            readonly states: readonly [];
            readonly actions: readonly [];
        };
        readonly scenarios: readonly ["separator-role-carries-aria-valuenow-min-max-and-optional-valuetext", "separator-orientation-is-perpendicular-to-the-splitter-axis-not-equal-to-it", "keyboard-arrow-keys-step-like-numberfield-home-and-end-jump-to-the-boundary", "drag-and-keyboard-resize-produce-the-same-snapped-value", "reuses-number-field-range-judgment-instead-of-a-new-numeric-domain", "no-collapse-to-hidden-pane-or-multi-separator-layout-in-this-contract"];
    };
    readonly datePicker: {
        readonly controlled: readonly ["selectedDate", "defaultSelectedDate", "onSelectionChange", "open", "defaultOpen", "onOpenChange"];
        readonly inputs: readonly ["grid", "displayValue", "focusedMonth", "defaultFocusedMonth"];
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "disabled", "readOnly", "busy"];
            readonly value: readonly ["empty", "selected", "open"];
            readonly validation: readonly ["valid", "invalid"];
        };
        readonly web: {
            readonly roles: readonly ["button", "dialog", "grid", "row", "gridcell"];
            readonly keyboard: readonly ["Tab", "Enter", "Space", "Escape", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"];
            readonly focus: "roving";
            readonly dismiss: readonly ["selection", "escape", "outside", "blur"];
        };
        readonly native: {
            readonly roles: readonly ["button", "dialog"];
            readonly states: readonly ["disabled", "expanded"];
            readonly actions: readonly ["activate", "dismiss"];
            readonly dismiss: readonly ["selection", "back", "outside"];
        };
        readonly scenarios: readonly ["visible-label-or-accessibility-label-names-trigger", "trigger-shows-the-product-formatted-display-value-or-placeholder", "popover-and-sheet-content-reuse-the-calendar-grid-contract-unchanged", "activating-an-enabled-date-commits-selection-and-closes", "disabled-dates-remain-focusable-but-never-commit-or-close", "clear-commits-null-and-closes-without-reopening", "escape-closes-without-commit-and-restores-trigger-focus", "outside-press-closes-without-commit", "controlled-owner-may-defer-a-selection-close-request", "changing-the-focused-month-never-changes-or-clears-the-selection", "a-month-building-grid-without-a-controlled-month-pages-itself-and-reopens-at-the-selected-month", "range-selection-is-not-part-of-the-contract"];
    };
    readonly timePicker: {
        readonly controlled: readonly ["value", "onValueChange"];
        readonly inputs: readonly ["labels", "minuteStep", "dayPeriod", "isTimeUnavailable", "presentation", "selectionStyle"];
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "disabled", "readOnly"];
            readonly value: readonly ["empty", "partial", "selected"];
            readonly interaction: readonly ["closed", "editing"];
        };
        readonly web: {
            readonly roles: readonly ["button", "dialog", "listbox", "option"];
            readonly keyboard: readonly ["Tab", "Enter", "Space", "Escape", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"];
            readonly focus: "roving";
            readonly dismiss: readonly ["action", "escape", "outside", "blur"];
        };
        readonly native: {
            readonly roles: readonly ["button", "dialog", "radio", "adjustable"];
            readonly states: readonly ["disabled", "expanded", "checked"];
            readonly actions: readonly ["activate", "dismiss", "increment", "decrement"];
            readonly dismiss: readonly ["action", "back", "outside"];
        };
        readonly scenarios: readonly ["two-columns-share-one-draft-and-overlay", "column-selection-never-dismisses", "confirm-commits-a-complete-available-HH:mm", "cancel-discards-edits", "external-value-reconciles-draft", "inline-parent-owns-confirmation", "unavailable-options-never-activate", "midnight-is-a-valid-value", "wheel-centers-available-slots-without-initial-commit", "wheel-adjustment-preserves-confirm-and-cancel", "confirm-waits-for-both-columns-to-stop"];
    };
    readonly sidePanel: {
        readonly controlled: readonly ["open", "defaultOpen", "onOpenChange", "dismissPolicy"];
        readonly defaults: {
            readonly modal: true;
            readonly dismissible: true;
            readonly dismissWhileBusy: false;
            readonly escapeDismiss: true;
            readonly outsideDismiss: true;
        };
        readonly configuration: {
            readonly edge: readonly ["start", "end"];
            readonly modal: readonly ["true", "false"];
        };
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "busy"];
            readonly value: readonly ["open"];
        };
        readonly web: {
            readonly roles: readonly ["dialog"];
            readonly keyboard: readonly ["Tab", "Escape"];
            readonly focus: "trap";
            readonly dismiss: readonly ["escape", "outside"];
        };
        readonly native: {
            readonly roles: readonly [];
            readonly states: readonly [];
            readonly actions: readonly [];
        };
        readonly scenarios: readonly ["edge-is-a-logical-start-or-end-direction-never-left-or-right", "modal-panels-trap-focus-and-lock-scroll-non-modal-panels-do-neither", "non-modal-panels-never-expose-outside-dismiss-the-type-forbids-it", "single-dismiss-callback-reports-the-concrete-reason", "busy-blocks-user-dismiss-programmatic-owner-close-is-always-allowed", "escape-dismisses-in-both-modal-and-non-modal-panels", "no-back-or-swipe-dismiss-reason-exists-on-this-web-only-platform", "reduced-motion-still-completes-the-exit-callback-once"];
    };
    readonly filePicker: {
        readonly controlled: readonly [];
        readonly inputs: readonly ["descriptor", "existingCount"];
        readonly events: readonly ["onSelect"];
        readonly configuration: {
            readonly mode: readonly ["single", "multiple"];
        };
        readonly defaults: {
            readonly mode: "single";
        };
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "disabled"];
            readonly interaction: readonly ["idle", "hover", "focusVisible", "pressed", "dragged"];
        };
        readonly web: {
            readonly roles: readonly ["button"];
            readonly keyboard: readonly ["Tab", "Enter", "Space"];
            readonly focus: "native";
        };
        readonly native: {
            readonly roles: readonly ["button"];
            readonly states: readonly ["disabled"];
            readonly actions: readonly ["activate"];
        };
        readonly scenarios: readonly ["selecting-files-never-mutates-already-accepted-items", "rejected-files-report-a-reason-without-blocking-the-rest-of-the-batch", "type-and-size-are-judged-at-selection-time-not-upload-time", "count-cap-accounts-for-already-selected-items-across-repeated-picks", "single-mode-behaves-as-an-implicit-one-file-count-cap", "web-dropzone-is-always-paired-with-a-reachable-button-trigger", "native-never-exposes-a-dropzone-trigger", "rejection-is-announced-without-relying-on-color-alone"];
    };
    readonly pagination: {
        readonly controlled: readonly ["currentPage", "onPageChange"];
        readonly inputs: readonly ["totalCount", "totalPages", "pageSize", "labels"];
        readonly configuration: {
            readonly window: readonly ["siblingCount", "boundaryCount"];
        };
        readonly stateAxes: {};
        readonly web: {
            readonly roles: readonly ["navigation"];
            readonly keyboard: readonly ["Tab", "Enter", "Space"];
            readonly focus: "native";
        };
        readonly native: {
            readonly roles: readonly ["button"];
            readonly states: readonly ["selected", "disabled"];
            readonly actions: readonly ["activate"];
        };
        readonly scenarios: readonly ["current-page-marked-and-announced-without-a-composed-live-region-spam", "ellipsis-is-decorative-and-excluded-from-the-accessible-tree", "previous-disabled-on-first-page-next-disabled-on-last-page", "single-page-renders-no-ellipsis-and-no-disabled-dead-buttons", "page-window-never-produces-two-consecutive-ellipses", "nav-landmark-present-with-a-localized-accessible-name"];
    };
    readonly popover: {
        readonly controlled: readonly ["open", "defaultOpen", "onOpenChange"];
        readonly defaults: {
            readonly openOn: import("./popover.js").PopoverOpenOn;
            readonly dismissible: true;
            readonly outsideDismiss: true;
            readonly escapeDismiss: true;
            readonly focusOutDismiss: true;
        };
        readonly stateAxes: {
            readonly value: readonly ["open"];
        };
        readonly web: {
            readonly roles: readonly ["dialog"];
            readonly keyboard: readonly ["Tab", "Escape"];
            readonly focus: "restore";
            readonly dismiss: readonly ["escape", "outside"];
        };
        readonly native: {
            readonly roles: readonly [];
            readonly states: readonly [];
            readonly actions: readonly [];
        };
        readonly scenarios: readonly ["focus-enters-surface-on-open", "escape-closes-and-restores-trigger-focus", "outside-pointer-close-does-not-cancel-the-original-interaction", "tabbing-past-last-focusable-child-closes-without-trapping", "optional-hover-opens-after-delay-and-survives-pointer-crossing", "hover-mode-retains-press-activation-for-touch-and-keyboard", "controlled-owner-programmatic-close-always-wins", "close-action-inside-content-closes-exactly-once", "trigger-while-open-does-not-reopen", "one-visible-popover-per-trigger"];
    };
    readonly tree: {
        readonly controlled: readonly ["expandedKeys", "defaultExpandedKeys", "onExpandedKeysChange", "selection", "asyncState"];
        readonly defaults: {
            readonly loop: false;
        };
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "disabled"];
            readonly value: readonly ["selected", "expanded"];
            readonly content: readonly ["idle", "loading", "loadingMore", "empty", "error"];
        };
        readonly web: {
            readonly roles: readonly ["tree", "treeitem", "group"];
            readonly keyboard: readonly ["Tab", "Enter", "Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End", "Typeahead"];
            readonly focus: "roving";
        };
        readonly native: {
            readonly roles: readonly [];
            readonly states: readonly [];
            readonly actions: readonly [];
        };
        readonly scenarios: readonly ["depth-and-sibling-position-are-announced-not-only-visual-indent", "arrow-expands-or-moves-to-the-first-child-arrow-collapses-or-moves-to-the-parent-respecting-rtl", "up-down-home-end-move-across-visible-nodes-only-collapsed-subtrees-are-skipped", "typeahead-matches-only-currently-visible-nodes", "disabled-gates-selection-only-expand-and-collapse-remain-available", "empty-children-array-is-rejected-a-node-either-omits-children-or-lists-at-least-one", "one-tab-stop-per-node-the-expand-collapse-glyph-is-decorative-not-a-nested-control", "drag-reorder-is-out-of-scope-until-a-real-product-need-exists"];
    };
    readonly uploadItem: {
        readonly controlled: readonly [];
        readonly inputs: readonly ["descriptor", "labels"];
        readonly events: readonly ["onCancel", "onRetry"];
        readonly stateAxes: {
            readonly content: readonly ["idle", "loading", "complete", "error"];
        };
        readonly web: {
            readonly roles: readonly ["group", "progressbar", "button"];
            readonly keyboard: readonly ["Tab", "Enter", "Space"];
            readonly focus: "native";
        };
        readonly native: {
            readonly roles: readonly ["progressbar", "button"];
            readonly states: readonly ["busy"];
            readonly actions: readonly ["cancel", "retry"];
        };
        readonly scenarios: readonly ["progress-is-announced-as-a-sentence-not-only-a-filled-bar", "cancel-is-reachable-only-while-uploading", "retry-is-reachable-only-while-error", "pending-and-success-expose-no-destructive-or-retry-action", "indeterminate-progress-falls-back-to-a-static-uploading-label", "reuses-the-shared-progress-recipe-instead-of-a-new-bar", "duplicate-ids-in-a-rendered-list-are-rejected"];
    };
    readonly form: {
        readonly controlled: readonly [];
        readonly inputs: readonly ["status", "formError", "fieldOrder"];
        readonly events: readonly ["onSubmit"];
        readonly defaults: {
            readonly errorAnnouncementPriority: "high";
        };
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "busy"];
            readonly content: readonly ["idle", "loading", "error"];
        };
        readonly web: {
            readonly roles: readonly ["alert"];
            readonly keyboard: readonly ["Tab", "Enter"];
            readonly focus: "native";
        };
        readonly native: {
            readonly roles: readonly ["alert"];
            readonly states: readonly ["busy"];
            readonly actions: readonly ["submit"];
        };
        readonly scenarios: readonly ["submitting-blocks-every-concurrent-submit-attempt", "each-submit-attempt-settles-its-result-exactly-once", "failed-submit-returns-to-a-resting-state-that-still-allows-retry", "succeeded-submit-remains-resting-and-allows-resubmission", "dispose-during-submit-settles-the-pending-attempt-as-interrupted", "disposed-session-rejects-further-submit-attempts", "form-level-error-never-carries-a-per-field-message", "first-invalid-field-in-render-order-receives-focus-on-submit-failure", "form-level-error-is-announced-when-no-field-target-exists"];
    };
    readonly numberField: {
        readonly controlled: readonly ["value", "defaultValue", "onValueChange"];
        readonly events: readonly ["onDraftValidityChange"];
        readonly stateAxes: {
            readonly availability: readonly ["enabled", "disabled", "readOnly"];
            readonly value: readonly ["empty", "filled"];
            readonly validation: readonly ["valid", "invalid"];
        };
        readonly web: {
            readonly roles: readonly ["spinbutton"];
            readonly keyboard: readonly ["Tab", "ArrowUp", "ArrowDown"];
            readonly focus: "native";
        };
        readonly native: {
            readonly roles: readonly ["text", "button"];
            readonly states: readonly ["disabled"];
            readonly actions: readonly ["focus", "setText", "increment", "decrement"];
        };
        readonly scenarios: readonly ["value-and-range-are-independent-controlled-inputs", "stepper-buttons-disable-at-min-and-max", "empty-disables-neither-stepper-direction", "keyboard-arrow-up-down-step-like-the-stepper-buttons", "invalid-is-a-numberfield-only-axis-independent-of-range", "text-that-reports-no-value-is-signalled-to-the-owner", "holding-a-stepper-repeats-the-same-step-and-stops-on-release-or-at-the-bound"];
    };
    readonly slider: {
        readonly controlled: readonly ["value", "defaultValue", "onValueChange"];
        readonly events: readonly ["onValueChangeEnd"];
        readonly defaults: {
            readonly pageMultiplier: 10;
        };
        readonly stateAxes: {
            readonly interaction: readonly ["idle", "hover", "focusVisible", "pressed", "dragged"];
            readonly availability: readonly ["enabled", "disabled"];
        };
        readonly web: {
            readonly roles: readonly ["slider"];
            readonly keyboard: readonly ["Tab", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"];
            readonly focus: "native";
        };
        readonly native: {
            readonly roles: readonly ["adjustable"];
            readonly states: readonly ["disabled"];
            readonly actions: readonly ["increment", "decrement"];
        };
        readonly scenarios: readonly ["label-then-value-then-range-announcement-order", "arrow-keys-step-by-one-increment", "page-keys-step-by-the-page-multiplier", "home-and-end-jump-to-min-and-max", "rtl-mirrors-the-track-without-reversing-logical-increment-actions", "continuous-change-and-interaction-end-are-separate-events", "non-divisible-ranges-preserve-exact-min-and-max-endpoints", "native-disable-during-drag-finishes-once-and-ignores-later-moves", "value-is-always-present-no-empty-state", "fill-color-is-never-the-only-value-cue", "range-two-handle-selection-is-out-of-scope-until-a-real-product-need-exists"];
    };
};
export type BehaviorName = keyof typeof behaviorRegistry;
export type CollectionKey = string;
export type CollectionItemTone = "neutral" | "danger";
export type CollectionItemDescriptor<Key extends CollectionKey = CollectionKey> = Readonly<{
    id: Key;
    label: string;
    textValue: string;
    description?: string;
    shortcut?: string;
    disabled?: boolean;
    tone?: CollectionItemTone;
}>;
/** Menu-only extension; danger tone and shortcut do not belong to Select. */
export type MenuItemDescriptor<Key extends CollectionKey = CollectionKey> = CollectionItemDescriptor<Key>;
type CollectionSectionLabel = Readonly<{
    label: string;
    accessibilityLabel?: string;
}> | Readonly<{
    label?: string;
    accessibilityLabel: string;
}>;
export type CollectionSectionDescriptor<Key extends CollectionKey = CollectionKey, SectionKey extends CollectionKey = CollectionKey> = Readonly<{
    id: SectionKey;
    items: readonly CollectionItemDescriptor<Key>[];
}> & CollectionSectionLabel;
export type MenuSectionDescriptor<Key extends CollectionKey = CollectionKey, SectionKey extends CollectionKey = CollectionKey> = CollectionSectionDescriptor<Key, SectionKey>;
export type NoSelectionModel = Readonly<{
    mode: "none";
}>;
export type SingleSelectionModel<Key extends CollectionKey = CollectionKey> = Readonly<{
    mode: "single";
    selectedKey: Key | null;
    defaultSelectedKey?: never;
    onSelectionChange(key: Key | null): void;
    disallowEmptySelection?: boolean;
}> | Readonly<{
    mode: "single";
    selectedKey?: never;
    defaultSelectedKey?: Key | null;
    onSelectionChange?: (key: Key | null) => void;
    disallowEmptySelection?: boolean;
}>;
export type MultipleSelectionModel<Key extends CollectionKey = CollectionKey> = Readonly<{
    mode: "multiple";
    selectedKeys: ReadonlySet<Key>;
    defaultSelectedKeys?: never;
    onSelectionChange(keys: ReadonlySet<Key>): void;
}> | Readonly<{
    mode: "multiple";
    selectedKeys?: never;
    defaultSelectedKeys?: ReadonlySet<Key>;
    onSelectionChange?: (keys: ReadonlySet<Key>) => void;
}>;
export type CollectionSelectionModel<Key extends CollectionKey = CollectionKey> = NoSelectionModel | SingleSelectionModel<Key> | MultipleSelectionModel<Key>;
export type AsyncCollectionState = Readonly<{
    status: "idle";
}> | Readonly<{
    status: "loading";
    message: string;
}> | Readonly<{
    status: "loadingMore";
    message: string;
}> | Readonly<{
    status: "empty";
    message: string;
}> | Readonly<{
    status: "error";
    message: string;
}>;
/**
 * Shared input semantics for future Select/Combobox renderers. Web may render a
 * popup while Native renders a sheet, but both consume the same stable keys.
 */
export type SelectItemDescriptor<Key extends CollectionKey = CollectionKey> = Omit<CollectionItemDescriptor<Key>, "shortcut" | "tone"> & Readonly<{
    shortcut?: never;
    tone?: never;
    /**
     * Shorter text for the closed field once this item is chosen; the option list and the accessible value keep
     * `label`. A full option name with its code ("도루저지율 (CSP)") wrapped a half-width field to two lines
     * (오늘야구 기록실, 2026-11-04).
     */
    selectedLabel?: string;
}>;
export type ControlledSelectSelection<Key extends CollectionKey = CollectionKey> = Readonly<{
    selectedKey: Key | null;
    defaultSelectedKey?: never;
    onSelectionChange(key: Key | null): void;
}>;
export type UncontrolledSelectSelection<Key extends CollectionKey = CollectionKey> = Readonly<{
    selectedKey?: never;
    defaultSelectedKey?: Key | null;
    onSelectionChange?: (key: Key | null) => void;
}>;
export type SelectSelection<Key extends CollectionKey = CollectionKey> = ControlledSelectSelection<Key> | UncontrolledSelectSelection<Key>;
export type ControlledComboboxInput = Readonly<{
    inputValue: string;
    defaultInputValue?: never;
    onInputValueChange(value: string): void;
}>;
export type UncontrolledComboboxInput = Readonly<{
    inputValue?: never;
    defaultInputValue?: string;
    onInputValueChange?: (value: string) => void;
}>;
export type ComboboxInput = ControlledComboboxInput | UncontrolledComboboxInput;
export type ComboboxFiltering = "local" | "external";
export type ComboboxCommitReason = "selection" | "clear";
//# sourceMappingURL=behaviors.d.ts.map