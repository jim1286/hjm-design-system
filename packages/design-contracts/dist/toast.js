export { liquidToastRecipe, resolveLiquidToastLayout, buildLiquidToastGeometry, validateLiquidToastAnchor } from "./toast-liquid.js";
export const toastBehaviorDefaults = {
    // 2026-10-02: product chose 3s over 5s for both presentations.
    durationMs: 3000,
    // 2027-01-01: an undo left standing followed people onto the next screen, and two products already ended it at 10s.
    actionDurationMs: 10_000,
    minimumDurationMs: 3000,
    priority: "normal",
    dismissOnAction: true,
    // 2027-01-01 (user decision): several toasts lie on each other, three at most, and a press opens them.
    maxVisible: 3,
    maxQueued: 20,
    duplicatePolicy: "update",
    timerUpdatePolicy: "preserve",
    overflowPolicy: "discard-oldest",
};
const toastTones = [
    "neutral",
    "info",
    "success",
    "warning",
    "danger",
];
function assertCopy(value, field) {
    if (value.trim().length === 0) {
        throw new TypeError(`Toast ${field} must not be empty`);
    }
}
/** Rejects ambiguous identity and inaccessible copy before anything is queued. */
export function validateToastDescriptor(descriptor) {
    assertCopy(descriptor.id, "id");
    if (descriptor.id !== descriptor.id.trim()) {
        throw new TypeError("Toast id must not start or end with whitespace");
    }
    assertCopy(descriptor.description, "description");
    assertCopy(descriptor.closeLabel, "closeLabel");
    if (descriptor.title !== undefined)
        assertCopy(descriptor.title, "title");
    if (descriptor.announcement !== undefined) {
        assertCopy(descriptor.announcement, "announcement");
    }
    if (descriptor.tone !== undefined && !toastTones.includes(descriptor.tone)) {
        throw new TypeError(`Unsupported Toast tone: ${String(descriptor.tone)}`);
    }
    if (descriptor.priority !== undefined &&
        descriptor.priority !== "normal" &&
        descriptor.priority !== "high") {
        throw new TypeError(`Unsupported Toast priority: ${String(descriptor.priority)}`);
    }
    if (descriptor.presentation !== undefined && !["standard", "liquid"].includes(descriptor.presentation)) {
        throw new TypeError(`Unsupported Toast presentation: ${String(descriptor.presentation)}`);
    }
    if (descriptor.durationMs !== undefined && descriptor.durationMs !== null) {
        if (!Number.isFinite(descriptor.durationMs) || descriptor.durationMs <= 0) {
            throw new RangeError("Toast durationMs must be a positive finite number or null");
        }
    }
    if (descriptor.progress !== undefined) {
        const { steps, current } = descriptor.progress;
        // Two to five steps keep the dot row on one line at the 320pt compact width.
        if (!Array.isArray(steps) || steps.length < 2 || steps.length > 5) {
            throw new RangeError("Toast progress needs 2 to 5 steps");
        }
        steps.forEach((step, index) => assertCopy(step, `progress.steps[${index}]`));
        if (!Number.isInteger(current) || current < 0 || current >= steps.length) {
            throw new RangeError("Toast progress current must index an existing step");
        }
    }
    if (descriptor.press) {
        assertCopy(descriptor.press.accessibilityLabel, "press.accessibilityLabel");
        if (typeof descriptor.press.onPress !== "function") {
            throw new TypeError("Toast press.onPress must be a function");
        }
    }
    if (descriptor.action) {
        assertCopy(descriptor.action.label, "action.label");
        if (descriptor.action.accessibilityLabel !== undefined) {
            assertCopy(descriptor.action.accessibilityLabel, "action.accessibilityLabel");
        }
    }
}
/** Only an explicit `null` stays; timed notices follow the shared 3-second floor. */
export function resolveToastDuration(descriptor) {
    validateToastDescriptor(descriptor);
    if (descriptor.durationMs === null)
        return null;
    if (descriptor.durationMs === undefined) {
        return descriptor.action || descriptor.press ? toastBehaviorDefaults.actionDurationMs : toastBehaviorDefaults.durationMs;
    }
    return Math.max(descriptor.durationMs, toastBehaviorDefaults.minimumDurationMs);
}
export function resolveToastDescriptor(descriptor) {
    validateToastDescriptor(descriptor);
    const title = descriptor.title ?? null;
    const base = title === null ? descriptor.description : `${title}. ${descriptor.description}`;
    // The visible step dots are decorative; the running step label is part of the spoken message.
    const announcement = descriptor.announcement ??
        (descriptor.progress ? `${base}. ${descriptor.progress.steps[descriptor.progress.current]}` : base);
    const action = descriptor.action
        ? {
            label: descriptor.action.label,
            accessibilityLabel: descriptor.action.accessibilityLabel ?? descriptor.action.label,
            onAction: descriptor.action.onAction,
            dismissOnAction: descriptor.action.dismissOnAction ?? toastBehaviorDefaults.dismissOnAction,
        }
        : null;
    return {
        id: descriptor.id,
        title,
        description: descriptor.description,
        tone: descriptor.tone ?? "neutral",
        presentation: descriptor.presentation ?? "standard",
        priority: descriptor.priority ?? toastBehaviorDefaults.priority,
        announcement,
        durationMs: resolveToastDuration(descriptor),
        action,
        press: descriptor.press ?? null,
        media: descriptor.media ?? null,
        progress: descriptor.progress ?? null,
        closeLabel: descriptor.closeLabel,
        onDismiss: descriptor.onDismiss ?? null,
    };
}
export function resolveToastAnnouncement(descriptor) {
    const resolved = resolveToastDescriptor(descriptor);
    return { message: resolved.announcement, priority: resolved.priority };
}
function assertElapsedTime(elapsedMs) {
    if (!Number.isFinite(elapsedMs) || elapsedMs < 0) {
        throw new RangeError("Toast elapsed time must be a non-negative finite number");
    }
}
/** Owns one notification's action, timer, and dismiss lifecycle exactly once. */
export function createToastSession(descriptor) {
    let resolved = resolveToastDescriptor(descriptor);
    let phase = "queued";
    let revision = 0;
    let elapsedMs = 0;
    // Apart from elapsedMs, so a persistent toast updated to a timed one still gets its whole time.
    let stoodMs = 0;
    let actionInvoked = false;
    let pressInvoked = false;
    let invokingControl = false;
    let dismissReason = null;
    let dismissNotified = false;
    let cachedSnapshot = null;
    const pausedBy = new Set();
    const listeners = new Set();
    const notify = () => {
        cachedSnapshot = null;
        for (const listener of listeners)
            listener();
    };
    const timerSnapshot = () => {
        if (resolved.durationMs === null) {
            return {
                status: "persistent",
                durationMs: null,
                remainingMs: null,
                standRemainingMs: phase !== "visible" || resolved.progress !== null || pausedBy.size > 0 || stoodMs >= toastBehaviorDefaults.minimumDurationMs
                    ? null
                    : toastBehaviorDefaults.minimumDurationMs - stoodMs,
                pausedBy: [...pausedBy],
            };
        }
        const remainingMs = Math.max(0, resolved.durationMs - elapsedMs);
        const status = phase === "queued"
            ? "waiting"
            : phase !== "visible"
                ? "stopped"
                : pausedBy.size > 0
                    ? "paused"
                    : "running";
        return {
            status,
            durationMs: resolved.durationMs,
            remainingMs,
            standRemainingMs: null,
            pausedBy: [...pausedBy],
        };
    };
    const snapshot = () => {
        cachedSnapshot ??= {
            revision,
            phase,
            descriptor: resolved,
            timer: timerSnapshot(),
            actionInvoked,
            pressInvoked,
            dismissReason,
        };
        return cachedSnapshot;
    };
    const announceDismiss = (reason) => {
        if (dismissNotified)
            return;
        dismissNotified = true;
        resolved.onDismiss?.(reason);
    };
    const finishImmediately = (reason) => {
        if (phase === "closed")
            return false;
        phase = "closed";
        dismissReason = reason;
        pausedBy.clear();
        notify();
        announceDismiss(reason);
        return true;
    };
    const session = {
        getSnapshot: snapshot,
        subscribe(listener) {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
        show() {
            if (phase !== "queued")
                return false;
            phase = "visible";
            notify();
            return true;
        },
        update(nextDescriptor, timerPolicy = toastBehaviorDefaults.timerUpdatePolicy) {
            if (phase === "closing" || phase === "closed")
                return false;
            if (nextDescriptor.id !== resolved.id) {
                throw new TypeError("A Toast session cannot change its stable id");
            }
            if (timerPolicy !== "preserve" && timerPolicy !== "restart") {
                throw new TypeError(`Unsupported Toast timer update policy: ${String(timerPolicy)}`);
            }
            const next = resolveToastDescriptor(nextDescriptor);
            resolved = next;
            revision += 1;
            actionInvoked = false;
            pressInvoked = false;
            dismissReason = null;
            dismissNotified = false;
            if (phase === "queued" || timerPolicy === "restart") {
                elapsedMs = 0;
                stoodMs = 0;
            }
            if (phase === "visible" &&
                resolved.durationMs !== null &&
                elapsedMs >= resolved.durationMs) {
                elapsedMs = resolved.durationMs;
                phase = "closing";
                dismissReason = "timeout";
            }
            notify();
            return true;
        },
        pause(reason) {
            if (phase !== "visible" || pausedBy.has(reason))
                return false;
            pausedBy.add(reason);
            notify();
            return true;
        },
        resume(reason) {
            if (phase !== "visible" || !pausedBy.delete(reason))
                return false;
            notify();
            return true;
        },
        advanceTime(deltaMs) {
            assertElapsedTime(deltaMs);
            if (deltaMs === 0 || phase !== "visible" || pausedBy.size > 0)
                return false;
            if (resolved.durationMs === null) {
                if (resolved.progress !== null || stoodMs >= toastBehaviorDefaults.minimumDurationMs)
                    return false;
                stoodMs = Math.min(toastBehaviorDefaults.minimumDurationMs, stoodMs + deltaMs);
                notify();
                return true;
            }
            elapsedMs = Math.min(resolved.durationMs, elapsedMs + deltaMs);
            if (elapsedMs >= resolved.durationMs) {
                phase = "closing";
                dismissReason = "timeout";
            }
            notify();
            return true;
        },
        invokeAction() {
            const action = resolved.action;
            if (phase !== "visible" || action === null || actionInvoked || invokingControl)
                return false;
            const invokedRevision = revision;
            actionInvoked = true;
            invokingControl = true;
            notify();
            try {
                action.onAction();
            }
            finally {
                invokingControl = false;
                if (action.dismissOnAction &&
                    phase === "visible" &&
                    revision === invokedRevision) {
                    phase = "closing";
                    dismissReason = "action";
                    pausedBy.clear();
                    notify();
                }
            }
            return true;
        },
        invokePress() {
            const press = resolved.press;
            if (phase !== "visible" || press === null || pressInvoked || invokingControl)
                return false;
            const invokedRevision = revision;
            pressInvoked = true;
            invokingControl = true;
            notify();
            try {
                press.onPress();
            }
            finally {
                invokingControl = false;
                // Match the reference's callback-then-dismiss ordering without closing a new
                // revision published by navigation, or re-entering another control mid-callback.
                if (phase === "visible" && revision === invokedRevision) {
                    phase = "closing";
                    dismissReason = "press";
                    pausedBy.clear();
                    notify();
                }
            }
            return true;
        },
        dismiss(reason) {
            if (phase === "closing" || phase === "closed")
                return false;
            if (phase === "queued")
                return finishImmediately(reason);
            phase = "closing";
            dismissReason = reason;
            pausedBy.clear();
            notify();
            return true;
        },
        completeExit() {
            if (phase !== "closing" || dismissReason === null)
                return false;
            return finishImmediately(dismissReason);
        },
        interrupt() {
            if (phase === "closed")
                return false;
            return finishImmediately("interrupted");
        },
    };
    return session;
}
function resolveStoreOptions(options) {
    const resolved = {
        maxVisible: options.maxVisible ?? toastBehaviorDefaults.maxVisible,
        maxQueued: options.maxQueued ?? toastBehaviorDefaults.maxQueued,
        duplicatePolicy: options.duplicatePolicy ?? toastBehaviorDefaults.duplicatePolicy,
        timerUpdatePolicy: options.timerUpdatePolicy ?? toastBehaviorDefaults.timerUpdatePolicy,
        overflowPolicy: options.overflowPolicy ?? toastBehaviorDefaults.overflowPolicy,
    };
    if (!Number.isInteger(resolved.maxVisible) || resolved.maxVisible < 1) {
        throw new RangeError("Toast maxVisible must be an integer of at least one");
    }
    if (!Number.isInteger(resolved.maxQueued) || resolved.maxQueued < 0) {
        throw new RangeError("Toast maxQueued must be a non-negative integer");
    }
    if (resolved.duplicatePolicy !== "update" && resolved.duplicatePolicy !== "ignore") {
        throw new TypeError(`Unsupported Toast duplicate policy: ${String(resolved.duplicatePolicy)}`);
    }
    if (resolved.timerUpdatePolicy !== "preserve" &&
        resolved.timerUpdatePolicy !== "restart") {
        throw new TypeError(`Unsupported Toast timer update policy: ${String(resolved.timerUpdatePolicy)}`);
    }
    if (resolved.overflowPolicy !== "discard-oldest" &&
        resolved.overflowPolicy !== "discard-newest") {
        throw new TypeError(`Unsupported Toast overflow policy: ${String(resolved.overflowPolicy)}`);
    }
    return resolved;
}
/**
 * Bounded FIFO coordinator. Visible items keep their slot through exit motion;
 * queued items begin timing only after promotion into a vacated slot. A persistent
 * item without progress leaves (reason `timeout`) for a queued one once it has stood
 * `minimumDurationMs`: it used to hold the queue until someone closed it (2027-01-01).
 */
export function createToastStore(options = {}) {
    const configuration = resolveStoreOptions(options);
    const sessions = new Map();
    const unsubscribers = new Map();
    const visibleIds = [];
    const queuedIds = [];
    const listeners = new Set();
    const globalPauseReasons = new Set();
    let disposed = false;
    let cachedSnapshot = null;
    const notify = () => {
        cachedSnapshot = null;
        for (const listener of listeners)
            listener();
    };
    const positionOf = (id) => visibleIds.includes(id) ? "visible" : "queued";
    const snapshot = () => {
        cachedSnapshot ??= {
            visible: visibleIds
                .map((id) => sessions.get(id)?.getSnapshot())
                .filter((entry) => entry !== undefined),
            queued: queuedIds
                .map((id) => sessions.get(id)?.getSnapshot())
                .filter((entry) => entry !== undefined),
        };
        return cachedSnapshot;
    };
    const removeId = (ids, id) => {
        const index = ids.indexOf(id);
        if (index >= 0)
            ids.splice(index, 1);
    };
    const detachWithoutPromotion = (id) => {
        const session = sessions.get(id);
        removeId(visibleIds, id);
        removeId(queuedIds, id);
        sessions.delete(id);
        unsubscribers.get(id)?.();
        unsubscribers.delete(id);
        cachedSnapshot = null;
        return session;
    };
    const promote = () => {
        while (!disposed && visibleIds.length < configuration.maxVisible) {
            const id = queuedIds.shift();
            if (id === undefined)
                return;
            const session = sessions.get(id);
            if (!session)
                continue;
            visibleIds.push(id);
            session.show();
            for (const reason of globalPauseReasons)
                session.pause(reason);
        }
    };
    const mayGiveWay = ({ phase, descriptor, timer }) => phase === "visible" &&
        descriptor.durationMs === null &&
        descriptor.progress === null &&
        timer.pausedBy.length === 0 &&
        timer.standRemainingMs === null;
    const giveWay = () => {
        const shown = visibleIds.flatMap((id) => sessions.get(id) ?? []);
        const leaving = shown.filter((session) => session.getSnapshot().phase === "closing").length;
        const needed = queuedIds.length - leaving;
        if (needed <= 0)
            return;
        shown.filter((session) => mayGiveWay(session.getSnapshot())).slice(0, needed).forEach((session) => session.dismiss("timeout"));
    };
    const removeClosed = (id) => {
        removeId(visibleIds, id);
        removeId(queuedIds, id);
        sessions.delete(id);
        unsubscribers.get(id)?.();
        unsubscribers.delete(id);
        promote();
    };
    const attach = (session) => {
        const id = session.getSnapshot().descriptor.id;
        sessions.set(id, session);
        const unsubscribe = session.subscribe(() => {
            if (session.getSnapshot().phase === "closed")
                removeClosed(id);
            notify();
        });
        unsubscribers.set(id, unsubscribe);
    };
    const discard = (descriptor) => {
        createToastSession(descriptor).dismiss("queue-overflow");
        return { outcome: "discarded", id: descriptor.id, reason: "queue-overflow" };
    };
    const store = {
        getSnapshot: snapshot,
        subscribe(listener) {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
        publish(descriptor, publishOptions = {}) {
            if (disposed)
                return { outcome: "ignored", id: descriptor.id, reason: "disposed" };
            validateToastDescriptor(descriptor);
            const existing = sessions.get(descriptor.id);
            if (existing) {
                if (existing.getSnapshot().phase === "closing") {
                    return { outcome: "ignored", id: descriptor.id, reason: "closing" };
                }
                const duplicatePolicy = publishOptions.duplicatePolicy ?? configuration.duplicatePolicy;
                if (duplicatePolicy !== "update" && duplicatePolicy !== "ignore") {
                    throw new TypeError(`Unsupported Toast duplicate policy: ${String(duplicatePolicy)}`);
                }
                if (duplicatePolicy === "ignore") {
                    return { outcome: "ignored", id: descriptor.id, reason: "duplicate" };
                }
                existing.update(descriptor, publishOptions.timerUpdatePolicy ?? configuration.timerUpdatePolicy);
                giveWay();
                return {
                    outcome: "updated",
                    id: descriptor.id,
                    position: positionOf(descriptor.id),
                };
            }
            if (visibleIds.length >= configuration.maxVisible) {
                if (configuration.maxQueued === 0)
                    return discard(descriptor);
                if (queuedIds.length >= configuration.maxQueued) {
                    if (configuration.overflowPolicy === "discard-newest") {
                        return discard(descriptor);
                    }
                    const oldestQueuedId = queuedIds[0];
                    if (oldestQueuedId !== undefined) {
                        const oldestQueued = detachWithoutPromotion(oldestQueuedId);
                        let dismissedWithoutError = false;
                        try {
                            oldestQueued?.dismiss("queue-overflow");
                            dismissedWithoutError = true;
                        }
                        finally {
                            // A throwing onDismiss must not leave external-store consumers
                            // with a stale snapshot of the removed queue entry.
                            if (!dismissedWithoutError)
                                notify();
                        }
                        // onDismiss/store subscribers may synchronously publish or dispose.
                        // Restart from the public entry point so capacity, duplicates, and
                        // disposed state use the actual post-callback store.
                        return store.publish(descriptor, publishOptions);
                    }
                }
            }
            const session = createToastSession(descriptor);
            attach(session);
            if (visibleIds.length < configuration.maxVisible) {
                visibleIds.push(descriptor.id);
                session.show();
                for (const reason of globalPauseReasons)
                    session.pause(reason);
                return { outcome: "added", id: descriptor.id, position: "visible" };
            }
            queuedIds.push(descriptor.id);
            notify();
            giveWay();
            return { outcome: "added", id: descriptor.id, position: "queued" };
        },
        invokePress(id) {
            return sessions.get(id)?.invokePress() ?? false;
        },
        invokeAction(id) {
            return sessions.get(id)?.invokeAction() ?? false;
        },
        dismiss(id, reason) {
            return sessions.get(id)?.dismiss(reason) ?? false;
        },
        close(id) {
            return sessions.get(id)?.dismiss("programmatic") ?? false;
        },
        pause(id, reason) {
            return sessions.get(id)?.pause(reason) ?? false;
        },
        resume(id, reason) {
            const resumed = sessions.get(id)?.resume(reason) ?? false;
            if (resumed)
                giveWay();
            return resumed;
        },
        pauseAll(reason) {
            if (disposed)
                return 0;
            globalPauseReasons.add(reason);
            return [...visibleIds].reduce((count, id) => count + (sessions.get(id)?.pause(reason) ? 1 : 0), 0);
        },
        resumeAll(reason) {
            globalPauseReasons.delete(reason);
            const resumed = [...visibleIds].reduce((count, id) => count + (sessions.get(id)?.resume(reason) ? 1 : 0), 0);
            if (resumed > 0)
                giveWay();
            return resumed;
        },
        advanceTime(deltaMs) {
            assertElapsedTime(deltaMs);
            const advanced = [...visibleIds].reduce((count, id) => count + (sessions.get(id)?.advanceTime(deltaMs) ? 1 : 0), 0);
            if (advanced > 0)
                giveWay();
            return advanced;
        },
        completeExit(id) {
            return sessions.get(id)?.completeExit() ?? false;
        },
        dispose() {
            if (disposed)
                return false;
            disposed = true;
            globalPauseReasons.clear();
            let firstError;
            for (const session of [...sessions.values()]) {
                try {
                    // One already on its way out was closed for a reason of its own.
                    if (!session.completeExit())
                        session.interrupt();
                }
                catch (error) {
                    firstError ??= error;
                }
            }
            notify();
            listeners.clear();
            if (firstError !== undefined)
                throw firstError;
            return true;
        },
    };
    return store;
}
//# sourceMappingURL=toast.js.map