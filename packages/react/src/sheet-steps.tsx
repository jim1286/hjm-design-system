"use client";

import { resolveSheetStep, resolveSheetStepDirection, sheetStepsRecipe, validateSheetStepBack, type SheetStep } from "@hjmds/design-contracts/components/sheet-steps";
import { ChevronLeft } from "lucide";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { IconButton } from "./actions.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { ContentTransition } from "./content-transition.js";
import { Heading } from "./heading.js";
import { LucideGlyph } from "./internal/lucide-glyph.js";
import { glyph } from "@hjmds/design-contracts/foundations";
import { Stack, Text } from "./layout.js";

export type { SheetStep } from "@hjmds/design-contracts/components/sheet-steps";
export type SheetStepsProps<Id extends string = string> = Readonly<{
  /** Every step in order; the order decides which way the content slides. */
  steps: readonly SheetStep<Id>[];
  step: Id;
  /** Omitted on the first step and on a finished one. */
  back?: Readonly<{ label: string; onClick: () => void; disabled?: boolean }>;
  /** The current step's content only. */
  children: ReactNode;
  layoutStyle?: HjmCompositionStyleProp;
}>;

/** The steps of one task inside an open Sheet. The product owns the step, its data and the sheet's footer action. */
export function SheetSteps<Id extends string = string>({ steps, step, back, children, layoutStyle }: SheetStepsProps<Id>) {
  const current = resolveSheetStep(steps, step);
  validateSheetStepBack(back);
  const [shown, setShown] = useState<Readonly<{ step: Id; direction: "forward" | "backward" }>>({ step, direction: "forward" });
  if (shown.step !== step) setShown({ step, direction: resolveSheetStepDirection(steps, shown.step, step) });
  const heading = useRef<HTMLHeadingElement>(null);
  const placed = useRef(step);
  // The control that moved the step is gone with it, so the reader continues from the new step's title. The Sheet places
  // focus when it opens.
  useEffect(() => {
    if (placed.current === step) return;
    placed.current = step;
    heading.current?.focus();
  }, [step]);
  return (
    <Stack gap={sheetStepsRecipe.gap} {...(layoutStyle === undefined ? {} : { layoutStyle })}>
      <Stack axis="inline" gap={sheetStepsRecipe.headerGap} align="center">
        {back ? (
          <IconButton label={back.label} tone="ghost" edge="start" onClick={back.onClick} disabled={back.disabled ?? false}>
            <LucideGlyph node={ChevronLeft} size={glyph.md} mirrored />
          </IconButton>
        ) : null}
        <Heading ref={heading} level={sheetStepsRecipe.headingLevel} tabIndex={-1} className="hjm-sheet-steps__title">{current.title}</Heading>
      </Stack>
      <ContentTransition stateKey={step} preset="slide" travelDirection={shown.direction} animateHeight>
        <Stack gap={sheetStepsRecipe.gap}>
          {current.description === undefined ? null : <Text tone="muted">{current.description}</Text>}
          {children}
        </Stack>
      </ContentTransition>
    </Stack>
  );
}
