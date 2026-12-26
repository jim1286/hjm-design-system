export type NativeModalTeardownTask = Readonly<{
    cancel(): void;
}>;
/**
 * Completes teardown after React removed an `animationType="none"` Modal host.
 * Callers must own visual exit before hiding the host; this is deliberately not
 * an estimator for React Native's built-in fade/slide animation.
 */
export declare function scheduleAfterNativeModalTeardown(complete: () => void): NativeModalTeardownTask;
//# sourceMappingURL=modal-lifecycle.d.ts.map