import { resolveSheetStep, resolveSheetStepDirection, sheetStepsRecipe, validateSheetStepBack, type SheetStep } from "@hjmds/design-contracts/components/sheet-steps";
import { glyph } from "@hjmds/design-contracts/foundations";
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { View } from "react-native";
import { IconButton } from "./actions.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { ContentTransition } from "./content-transition.js";
import { Heading } from "./heading.js";
import { focusAccessibleHost } from "./internal/accessible-focus.js";
import { ChevronGlyph } from "./internal/lucide-glyph.js";
import { Stack, Text } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";

export type { SheetStep } from "@hjmds/design-contracts/components/sheet-steps";
export type SheetStepsProps<Id extends string = string> = Readonly<{
  /** Every step in order; the order decides which way the content slides. */
  steps: readonly SheetStep<Id>[];
  step: Id;
  /** Omitted on the first step and on a finished one. */
  back?: Readonly<{ label: string; onPress: () => void; disabled?: boolean }>;
  /** The current step's content only. */
  children: ReactNode;
  layoutStyle?: HjmCompositionStyleProp;
}>;

/** The steps of one task inside an open Sheet. The product owns the step, its data and the sheet's footer action. */
export function SheetSteps<Id extends string = string>({ steps, step, back, children, layoutStyle }: SheetStepsProps<Id>) {
  const current = resolveSheetStep(steps, step);
  validateSheetStepBack(back);
  const { colors } = useHjmNativeTheme();
  const [shown, setShown] = useState<Readonly<{ step: Id; direction: "forward" | "backward" }>>({ step, direction: "forward" });
  if (shown.step !== step) setShown({ step, direction: resolveSheetStepDirection(steps, shown.step, step) });
  const heading = useRef<ComponentRef<typeof View>>(null);
  const placed = useRef(step);
  // The control that moved the step is gone with it, so the reader continues from the new step's title. The Sheet places
  // focus when it opens.
  useEffect(() => {
    if (placed.current === step) return;
    placed.current = step;
    focusAccessibleHost(heading.current);
  }, [step]);
  return (
    <Stack gap={sheetStepsRecipe.gap} {...(layoutStyle === undefined ? {} : { layoutStyle })}>
      <Stack axis="inline" gap={sheetStepsRecipe.headerGap} align="center">
        {back ? (
          <IconButton label={back.label} tone="ghost" edge="start" onPress={back.onPress} disabled={back.disabled ?? false}>
            <ChevronGlyph direction="start" size={glyph.md} color={colors.text} />
          </IconButton>
        ) : null}
        <View ref={heading} accessible accessibilityRole="header" accessibilityLabel={current.title} style={{ flex: 1, minWidth: 0 }}>
          <Heading level={sheetStepsRecipe.headingLevel}>{current.title}</Heading>
        </View>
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
