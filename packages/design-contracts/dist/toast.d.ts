import type { ToastTone } from "./component-recipes.js";
export { liquidToastRecipe, resolveLiquidToastLayout, buildLiquidToastGeometry, validateLiquidToastAnchor } from "./toast-liquid.js";
export type { LiquidToastAnchor, LiquidToastLayout } from "./toast-liquid.js";
export type ToastId = string;
/** `liquid` is deprecated (2027-01-01): use `standard`. */
export type ToastPresentation = "standard" | "liquid";
export type ToastAnnouncementPriority = "normal" | "high";
export type ToastPauseReason = "pointer" | "focus" | "window" | "gesture"
/** The stack is open and being read. */
 | "stack" | "programmatic" | "presentation" | "occlusion";
export type ToastDismissReason = "timeout" | "action" | "press" | "close-action" | "escape" | "swipe" | "programmatic" | "queue-overflow" | "interrupted";
export type ToastDuplicatePolicy = "update" | "ignore";
export type ToastTimerUpdatePolicy = "preserve" | "restart";
export type ToastOverflowPolicy = "discard-oldest" | "discard-newest";
export type ToastActionDescriptor = Readonly<{
    label: string;
    accessibilityLabel?: string;
    onAction(): void;
    dismissOnAction?: boolean;
}>;
/**
 * Ordered steps of a background task shown inside the toast panel (1.20 panel toast).
 * `current` is the zero-based index of the running step; earlier steps read as done.
 */
export type ToastProgressDescriptor = Readonly<{
    steps: readonly string[];
    current: number;
}>;
/**
 * Renderer-neutral copy and behavior for one notification. Copy stays plain
 * text so Web and Native can announce the exact same message without accepting
 * renderer nodes in the core package. `media` is the one exception: a decorative
 * leading visual (product mascot, avatar, icon) that the core never inspects and
 * only passes through to the renderer, which hides it from assistive technology.
 * 2026-10-10 BurnTok asked for its review mascot inside the toast; a renderer-only
 * field was rejected because the store resolves descriptors and would drop it.
 */
export type ToastDescriptor = Readonly<{
    /** Stable product-owned identity used for in-place de-duplication. */
    id: ToastId;
    title?: string;
    description: string;
    tone?: ToastTone;
    /**
     * Optional Native presentation; unsupported renderers retain the standard surface.
     * @deprecated Leave it out (2027-01-01): every toast uses `standard`.
     */
    presentation?: ToastPresentation;
    /** High priority interrupts; normal priority waits for a graceful announcement. */
    priority?: ToastAnnouncementPriority;
    /** Optional localized announcement when visible copy needs extra context. */
    announcement?: string;
    /**
     * Omitted: `toastBehaviorDefaults.durationMs`, or `actionDurationMs` with an `action` or `press`. `null` stays until
     * closed, but gives way to a waiting toast unless it shows `progress`. Short durations clamp to the configured floor.
     */
    durationMs?: number | null;
    action?: ToastActionDescriptor;
    /** Whole-card activation; sibling action/close controls remain independent. */
    press?: Readonly<{
        accessibilityLabel: string;
        onPress(): void;
    }>;
    /** Decorative leading visual that replaces the tone badge (ReactNode on Web/Native). */
    media?: unknown;
    /** Step progress of a running task, announced with the current step label. */
    progress?: ToastProgressDescriptor;
    /** Required localized name for the icon-only close affordance. */
    closeLabel: string;
    onDismiss?: (reason: ToastDismissReason) => void;
}>;
export type ResolvedToastActionDescriptor = Readonly<{
    label: string;
    accessibilityLabel: string;
    onAction(): void;
    dismissOnAction: boolean;
}>;
export type ResolvedToastDescriptor = Readonly<{
    id: ToastId;
    title: string | null;
    description: string;
    tone: ToastTone;
    presentation: ToastPresentation;
    priority: ToastAnnouncementPriority;
    announcement: string;
    durationMs: number | null;
    action: ResolvedToastActionDescriptor | null;
    press: NonNullable<ToastDescriptor["press"]> | null;
    media: unknown;
    progress: ToastProgressDescriptor | null;
    closeLabel: string;
    onDismiss: ((reason: ToastDismissReason) => void) | null;
}>;
export type ToastAnnouncement = Readonly<{
    message: string;
    priority: ToastAnnouncementPriority;
}>;
export declare const toastBehaviorDefaults: {
    readonly durationMs: 3000;
    readonly actionDurationMs: 10000;
    readonly minimumDurationMs: 3000;
    readonly priority: "normal";
    readonly dismissOnAction: true;
    readonly maxVisible: 3;
    readonly maxQueued: 20;
    readonly duplicatePolicy: "update";
    readonly timerUpdatePolicy: "preserve";
    readonly overflowPolicy: "discard-oldest";
};
/** Rejects ambiguous identity and inaccessible copy before anything is queued. */
export declare function validateToastDescriptor(descriptor: ToastDescriptor): void;
/** Only an explicit `null` stays; timed notices follow the shared 3-second floor. */
export declare function resolveToastDuration(descriptor: ToastDescriptor): number | null;
export declare function resolveToastDescriptor(descriptor: ToastDescriptor): ResolvedToastDescriptor;
export declare function resolveToastAnnouncement(descriptor: ToastDescriptor): ToastAnnouncement;
export type ToastPhase = "queued" | "visible" | "closing" | "closed";
export type ToastTimerStatus = "waiting" | "running" | "paused" | "persistent" | "stopped";
export type ToastTimerSnapshot = Readonly<{
    status: ToastTimerStatus;
    durationMs: number | null;
    remainingMs: number | null;
    /**
     * While a persistent toast still has to stand before it may give way to a waiting one: the ms left, which the renderer
     * advances like `remainingMs`. `null` once it has stood, while paused, and for timed and progress toasts.
     */
    standRemainingMs: number | null;
    pausedBy: readonly ToastPauseReason[];
}>;
export type ToastSessionSnapshot = Readonly<{
    revision: number;
    phase: ToastPhase;
    descriptor: ResolvedToastDescriptor;
    timer: ToastTimerSnapshot;
    actionInvoked: boolean;
    pressInvoked: boolean;
    dismissReason: ToastDismissReason | null;
}>;
export type ToastSession = Readonly<{
    getSnapshot(): ToastSessionSnapshot;
    subscribe(listener: () => void): () => void;
    /** Starts visibility and the timer. Queued time is never counted. */
    show(): boolean;
    update(descriptor: ToastDescriptor, timerPolicy?: ToastTimerUpdatePolicy): boolean;
    pause(reason: ToastPauseReason): boolean;
    resume(reason: ToastPauseReason): boolean;
    /** Advances a renderer-owned clock; no global timer or Date dependency exists. */
    advanceTime(elapsedMs: number): boolean;
    invokeAction(): boolean;
    invokePress(): boolean;
    dismiss(reason: ToastDismissReason): boolean;
    /** Renderers call this once exit motion or immediate reduced-motion exit finishes. */
    completeExit(): boolean;
    interrupt(): boolean;
}>;
/** Owns one notification's action, timer, and dismiss lifecycle exactly once. */
export declare function createToastSession(descriptor: ToastDescriptor): ToastSession;
export type ToastStoreOptions = Readonly<{
    maxVisible?: number;
    maxQueued?: number;
    duplicatePolicy?: ToastDuplicatePolicy;
    timerUpdatePolicy?: ToastTimerUpdatePolicy;
    overflowPolicy?: ToastOverflowPolicy;
}>;
export type ToastPublishOptions = Readonly<{
    duplicatePolicy?: ToastDuplicatePolicy;
    timerUpdatePolicy?: ToastTimerUpdatePolicy;
}>;
export type ToastPublishResult = Readonly<{
    outcome: "added";
    id: ToastId;
    position: "visible" | "queued";
}> | Readonly<{
    outcome: "updated";
    id: ToastId;
    position: "visible" | "queued";
}> | Readonly<{
    outcome: "ignored";
    id: ToastId;
    reason: "duplicate" | "closing" | "disposed";
}> | Readonly<{
    outcome: "discarded";
    id: ToastId;
    reason: "queue-overflow";
}>;
export type ToastStoreSnapshot = Readonly<{
    visible: readonly ToastSessionSnapshot[];
    queued: readonly ToastSessionSnapshot[];
}>;
export type ToastStore = Readonly<{
    getSnapshot(): ToastStoreSnapshot;
    subscribe(listener: () => void): () => void;
    publish(descriptor: ToastDescriptor, options?: ToastPublishOptions): ToastPublishResult;
    invokeAction(id: ToastId): boolean;
    invokePress(id: ToastId): boolean;
    dismiss(id: ToastId, reason: ToastDismissReason): boolean;
    /** Stable-id programmatic close shortcut. */
    close(id: ToastId): boolean;
    pause(id: ToastId, reason: ToastPauseReason): boolean;
    resume(id: ToastId, reason: ToastPauseReason): boolean;
    pauseAll(reason: ToastPauseReason): number;
    resumeAll(reason: ToastPauseReason): number;
    advanceTime(elapsedMs: number): number;
    completeExit(id: ToastId): boolean;
    /**
     * Provider teardown closes every item exactly once without waiting for motion. The store is over, not broken: whoever
     * still holds it (a child's effect cleanup, a request that comes back late) is told that nothing was published, closed
     * or counted. It used to throw, and took the whole tree down from such a cleanup (2026-12-24 review).
     */
    dispose(): boolean;
}>;
/**
 * Bounded FIFO coordinator. Visible items keep their slot through exit motion;
 * queued items begin timing only after promotion into a vacated slot. A persistent
 * item without progress leaves (reason `timeout`) for a queued one once it has stood
 * `minimumDurationMs`: it used to hold the queue until someone closed it (2027-01-01).
 */
export declare function createToastStore(options?: ToastStoreOptions): ToastStore;
//# sourceMappingURL=toast.d.ts.map