import type { ColorReference } from "./color-references.js";
import type { FontWeightValue, TextVariant } from "./foundations.js";
import type { SemanticIconName } from "./icon.js";
import { control, fontWeight, glyph, motion, spacing, stroke } from "./foundations.js";
import { semanticColors } from "./semantic-colors.js";

/** One cursor and navigation policy shared by every presentation. */
export type StepStatus = "pending" | "current" | "complete" | "error";

/** Only the cursor step can be "current" or "error"; every other step is derived. */
// "complete" marks a finished flow; see docs/steps.md.
export type StepCursorStatus = Extract<StepStatus, "current" | "error" | "complete">;

export type StepItemDescriptor<Id extends string = string> = Readonly<{
  id: Id;
  label: string;
  description?: string;
}>;

/**
 * A single stable cursor (`currentStepId`) is the source of truth instead of a
 * per-item status array, so "two current steps" or "a completed step past an
 * unresolved error" cannot be represented. Linear navigation only returns before the cursor. Free reading navigation
 * can select any step without changing the single-cursor state model.
 */
export type StepsDescriptor<Id extends string = string> = Readonly<{
  steps: readonly StepItemDescriptor<Id>[];
  currentStepId: Id;
  currentStepStatus?: StepCursorStatus;
  /** Free navigation is for reading flows; linear remains the default for validated forms. */
  navigationMode?: "linear" | "free";
}>;

export type StepsPresentation = "focus" | "compact" | "vertical";

export function validateStepsPresentation(presentation: StepsPresentation, overviewLabel?: string): void {
  if (!["focus", "compact", "vertical"].includes(presentation)) throw new TypeError(`Unsupported Steps presentation: ${presentation}`);
  if (presentation === "compact" && !overviewLabel?.trim()) throw new TypeError("Compact Steps requires a localized overviewLabel");
}

export const stepsDefaults = {
  presentation: "focus",
  currentStepStatus: "current",
} as const satisfies Readonly<{ currentStepStatus: StepCursorStatus; presentation: StepsPresentation }>;

export type StepsStatusLabels = Readonly<{
  pending: string;
  current: string;
  complete: string;
  error: string;
}>;

export type StepsAccessibleNameInfo = Readonly<{
  position: number;
  total: number;
  label: string;
}>;

/**
 * Products own the exact phrase order and counter-word grammar (Korean
 * "3단계 중 2단계" does not translate structurally to English "step 2 of 3"),
 * so the resolver invokes this composer instead of assembling copy itself.
 */
export type ComposeStepsAccessibleName = (
  info: StepsAccessibleNameInfo,
) => string;

export type ResolvedStepDescriptor<Id extends string = string> =
  StepItemDescriptor<Id> &
    Readonly<{
      status: StepStatus;
      /** 1-indexed so position and label both preserve reading order for renderers. */
      position: number;
      total: number;
      /** Primary accessible name: order + label. Never says status by itself. */
      accessibleName: string;
      /** Supplementary status announcement (Web aria-describedby text / RN accessibilityHint). */
      statusLabel: string;
      /**
       * Strictly before the cursor. Only these steps become buttons when the product supplies a step press handler:
       * jumping forward would skip validation, and the cursor step is where the user already is (2026-10-18).
       */
      revisitable: boolean;
    }>;

export type ResolveStepsOptions = Readonly<{
  statusLabels: StepsStatusLabels;
  composeAccessibleName: ComposeStepsAccessibleName;
}>;

function assertNonEmpty(value: string, field: string): void {
  if (value.trim().length === 0) {
    throw new TypeError(`Steps ${field} must not be empty`);
  }
}

export function validateStepItemDescriptor<Id extends string>(
  step: StepItemDescriptor<Id>,
): void {
  assertNonEmpty(step.id, "item id");
  if (step.id !== step.id.trim()) {
    throw new TypeError("Steps item id must not start or end with whitespace");
  }
  assertNonEmpty(step.label, "item label");
  if (step.description !== undefined) {
    assertNonEmpty(step.description, "item description");
  }
}

export function validateStepsDescriptor<Id extends string>(
  descriptor: StepsDescriptor<Id>,
): void {
  if (descriptor.navigationMode !== undefined && descriptor.navigationMode !== "linear" && descriptor.navigationMode !== "free") {
    throw new TypeError(`Unsupported Steps navigationMode: ${String(descriptor.navigationMode)}`);
  }
  // One step is a flow whose other steps are gone or still to come; the renderers draw none of an empty one.
  if (descriptor.steps.length < 1) {
    throw new RangeError("Steps must contain at least one step");
  }
  const ids = new Set<Id>();
  for (const step of descriptor.steps) {
    validateStepItemDescriptor(step);
    if (ids.has(step.id)) {
      throw new TypeError(`Duplicate Steps item id: ${step.id}`);
    }
    ids.add(step.id);
  }
  if (!ids.has(descriptor.currentStepId)) {
    throw new RangeError(
      `Steps currentStepId does not match any step id: ${String(descriptor.currentStepId)}`,
    );
  }
  if (
    descriptor.currentStepStatus !== undefined &&
    descriptor.currentStepStatus !== "current" &&
    descriptor.currentStepStatus !== "error" &&
    descriptor.currentStepStatus !== "complete"
  ) {
    throw new TypeError(
      `Unsupported Steps currentStepStatus: ${String(descriptor.currentStepStatus)}`,
    );
  }
}

export function validateStepsStatusLabels(labels: StepsStatusLabels): void {
  if (labels === null || typeof labels !== "object") {
    throw new TypeError("Steps statusLabels must be an object");
  }
  for (const key of ["pending", "current", "complete", "error"] as const) {
    const value = labels[key];
    if (typeof value !== "string" || value.trim().length === 0) {
      throw new TypeError(`Steps statusLabels.${key} must not be empty`);
    }
  }
}

/** A step is visually and semantically "reached" once it is no longer waiting. */
export function isStepReached(status: StepStatus): boolean {
  return status !== "pending";
}

/**
 * Derives every step's status from its position relative to the single
 * cursor, then attaches the order-preserving accessible name and the
 * supplementary status announcement. Throws on a malformed descriptor,
 * labels bag, or composer instead of silently rendering an inconsistent flow.
 */
export function resolveStepsDescriptor<Id extends string>(
  descriptor: StepsDescriptor<Id>,
  options: ResolveStepsOptions,
): readonly ResolvedStepDescriptor<Id>[] {
  validateStepsDescriptor(descriptor);
  validateStepsStatusLabels(options.statusLabels);
  if (typeof options.composeAccessibleName !== "function") {
    throw new TypeError("Steps composeAccessibleName must be a function");
  }

  const currentStepStatus =
    descriptor.currentStepStatus ?? stepsDefaults.currentStepStatus;
  const total = descriptor.steps.length;
  const cursorIndex = descriptor.steps.findIndex(
    (step) => step.id === descriptor.currentStepId,
  );

  return descriptor.steps.map((step, index) => {
    const status: StepStatus =
      index < cursorIndex
        ? "complete"
        : index > cursorIndex
          ? "pending"
          : currentStepStatus;
    const position = index + 1;
    const accessibleName = options.composeAccessibleName({
      position,
      total,
      label: step.label,
    });
    if (typeof accessibleName !== "string" || accessibleName.trim().length === 0) {
      throw new TypeError(
        "Steps composeAccessibleName must return a non-empty string",
      );
    }
    return {
      ...step,
      status,
      position,
      total,
      accessibleName,
      statusLabel: options.statusLabels[status],
      revisitable: index < cursorIndex,
    };
  });
}

export const stepsRecipe = {
  slots: [
    "root",
    "step",
    "indicator",
    "marker",
    "connector",
    "label",
    "description",
  ] as const,
  gap: spacing.xs,
  // Spint review (2026-10-21): keep endpoint marks inset and give illustrated marks breathing room.
  paddingInline: spacing.md,
  indicator: {
    size: glyph.xl,
    // Illustrated product marks retain the space approved in the Spint review.
    customSize: glyph.xxl,
    borderWidth: stroke.default,
    activeBorderWidth: stroke.strong,
    /** null means the renderer shows the step's own position number instead of a glyph. */
    marks: {
      pending: null,
      current: null,
      complete: "check",
      error: "error",
    },
    border: {
      pending: semanticColors.border.default,
      // Brand, not ink (2026-12-23): a black disc was the heaviest mark on the screen and matched no other "current".
      current: semanticColors.action.brand.background,
      // Done is the brand at rest (2027-01-01); a dark ring around a tick read as heavier than the step being done.
      complete: semanticColors.border.none,
      error: semanticColors.feedback.danger.border,
    },
    background: {
      pending: null,
      current: semanticColors.action.brand.background,
      complete: semanticColors.selection.background,
      error: semanticColors.feedback.danger.badgeBackground,
    },
    content: {
      pending: semanticColors.content.secondary,
      current: semanticColors.action.brand.content,
      complete: semanticColors.selection.content,
      error: semanticColors.feedback.danger.foreground,
    },
  },
  connector: {
    height: stroke.default,
    tone: {
      reached: semanticColors.action.brand.background,
      unreached: semanticColors.border.default,
    },
  },
  label: {
    textVariant: "label",
    fontWeight: fontWeight.medium,
    color: {
      pending: semanticColors.content.secondary,
      current: semanticColors.content.primary,
      complete: semanticColors.content.primary,
      error: semanticColors.feedback.danger.foreground,
    },
  },
  description: {
    textVariant: "caption",
    color: semanticColors.content.secondary,
  },
  /** A revisitable step is one button over its marker and label; the shared touch minimum applies to the whole cell. */
  press: {
    minTouchTarget: control.minTouchTarget,
  },
  // User selected the focus proposal on 2026-10-23: neutral current fill, quieter completed rail.
  transitionDuration: motion.normal,
  segmentHeight: spacing.xxs,
  segmentUnreached: semanticColors.selection.background,
} as const satisfies {
  slots: readonly string[];
  gap: number;
  paddingInline: number;
  indicator: {
    size: number;
    customSize: number;
    borderWidth: number;
    activeBorderWidth: number;
    marks: Record<StepStatus, SemanticIconName | null>;
    border: Record<StepStatus, ColorReference>;
    background: Record<StepStatus, ColorReference | null>;
    content: Record<StepStatus, ColorReference>;
  };
  connector: {
    height: number;
    tone: Record<"reached" | "unreached", ColorReference>;
  };
  label: {
    textVariant: TextVariant;
    fontWeight: FontWeightValue;
    color: Record<StepStatus, ColorReference>;
  };
  description: {
    textVariant: TextVariant;
    color: ColorReference;
  };
  press: {
    minTouchTarget: number;
  };
  transitionDuration: number;
  segmentHeight: number;
  segmentUnreached: ColorReference;
};
