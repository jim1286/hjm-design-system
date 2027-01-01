import { completionScreenRecipe, validateCompletionScreen, type CompletionScreenDescriptor } from "@hjmds/design-contracts/components/completion-screen";
import { Children, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { BottomCTA, type BottomCTAAction } from "./actions.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { Result, type ResultProps } from "./feedback.js";
import { EnterRise, ResultEntranceContext, useResultEntrance } from "./internal/result-entrance.js";
import { Stack } from "./primitives.js";
import { useHjmNativeTheme } from "./provider.js";
import { ScreenLayout, type ScreenLayoutProps } from "./screens.js";

export type CompletionScreenProps = Omit<CompletionScreenDescriptor, "status"> & Readonly<{
  /** Names the screen; not drawn, because the outcome is the visible title. */
  screenTitle: string;
  status?: CompletionScreenDescriptor["status"];
  renderIcon?: NonNullable<ResultProps["renderIcon"]>;
  /** What the flow produced (a receipt, the new item). */
  children?: ReactNode;
  primaryAction: BottomCTAAction;
  secondaryAction?: BottomCTAAction;
  exit?: NonNullable<ScreenLayoutProps["exit"]>;
  /** A decorative layer over the screen, e.g. `<Celebration eventId={…} />`. Never pressable or spoken. */
  celebration?: ReactNode;
  safeAreaTop?: number;
  safeAreaBottom?: number;
  layoutStyle?: HjmCompositionStyleProp;
}>;

/**
 * The end of a flow: one outcome in the middle, the next action fixed at the bottom. The outcome enters once, when the
 * screen mounts; the actions stand from the first frame.
 */
export function CompletionScreen({ screenTitle, status = completionScreenRecipe.defaults.status, title, description, renderIcon, children, primaryAction, secondaryAction, exit, celebration, safeAreaTop, safeAreaBottom, layoutStyle }: CompletionScreenProps) {
  const outcome = { status, title, ...(description === undefined ? {} : { description }) };
  validateCompletionScreen(outcome);
  const entrance = useResultEntrance(useHjmNativeTheme().environment.reducedMotion);
  return (
    <View style={[{ flex: 1, minHeight: 0 }, layoutStyle]}>
      <ScreenLayout title={screenTitle} titleVisibility="hidden" contentAlignment="center"
        {...(exit === undefined ? {} : { exit })}
        {...(safeAreaTop === undefined ? {} : { safeAreaTop })}
        {...(safeAreaBottom === undefined ? {} : { safeAreaBottom })}
        footer={<BottomCTA primaryAction={primaryAction} {...(secondaryAction === undefined ? {} : { secondaryAction })} />}>
        <Stack gap={completionScreenRecipe.gap}>
          <ResultEntranceContext.Provider value={entrance}>
            <Result {...outcome} {...(renderIcon === undefined ? {} : { renderIcon })} />
          </ResultEntranceContext.Provider>
          {Children.toArray(children).length === 0 ? null : (
            <EnterRise progress={entrance.content} distance={entrance.distance}><Stack gap={completionScreenRecipe.gap}>{children}</Stack></EnterRise>
          )}
        </Stack>
      </ScreenLayout>
      {celebration === undefined ? null : (
        <View testID="hjm-completion-celebration" pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>{celebration}</View>
      )}
    </View>
  );
}
