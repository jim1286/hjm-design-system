"use client";

import { completionScreenRecipe, validateCompletionScreen, type CompletionScreenDescriptor } from "@hjmds/design-contracts/components/completion-screen";
import { motion, spring, springSettleDuration, stagger } from "@hjmds/design-contracts/foundations";
import type { CSSProperties, ReactNode } from "react";
import { BottomCTA, type BottomCTAAction } from "./bottom-cta.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { Result } from "./feedback.js";
import { useEntering, useEntranceStyle } from "./internal/entrance.js";
import { Stack } from "./layout.js";
import { ScreenLayout, type ScreenLayoutProps } from "./screens.js";

export type CompletionScreenProps = Omit<CompletionScreenDescriptor, "status"> & Readonly<{
  /** Names the screen; not drawn, because the outcome is the visible title. */
  screenTitle: string;
  status?: CompletionScreenDescriptor["status"];
  icon?: ReactNode;
  /** What the flow produced (a receipt, the new item). */
  children?: ReactNode;
  primaryAction: BottomCTAAction;
  secondaryAction?: BottomCTAAction;
  exit?: NonNullable<ScreenLayoutProps["exit"]>;
  /** A decorative layer over the screen, e.g. `<Celebration eventId={…} />`. Never pressable or spoken. */
  celebration?: ReactNode;
  as?: NonNullable<ScreenLayoutProps["as"]>;
  layoutStyle?: HjmCompositionStyleProp;
}>;

const { entrance } = completionScreenRecipe;
// Until the icon's spring rests or the content, third after the icon, has risen.
const entranceDuration = Math.max(springSettleDuration(spring[entrance.iconSpring]), motion.normal + 3 * stagger.step);

/**
 * The end of a flow: one outcome in the middle, the next action fixed at the bottom. The outcome enters once, when the
 * screen mounts; the actions stand from the first frame.
 */
export function CompletionScreen({ screenTitle, status = completionScreenRecipe.defaults.status, title, description, icon, children, primaryAction, secondaryAction, exit, celebration, as, layoutStyle }: CompletionScreenProps) {
  const outcome = { status, title, ...(description === undefined ? {} : { description }) };
  validateCompletionScreen(outcome);
  const entering = useEntering(true, entranceDuration);
  const entranceStyle = useEntranceStyle();
  return (
    <div className="hjm-completion-screen" data-entering={entering || undefined} style={entering
      ? { ...entranceStyle, "--hjm-enter-icon-fade": `${entrance.iconFade}ms`, "--hjm-enter-icon-scale": entrance.iconScale, ...layoutStyle } as CSSProperties
      : layoutStyle}>
      <ScreenLayout title={screenTitle} titleVisibility="hidden" contentAlignment="center"
        {...(exit === undefined ? {} : { exit })}
        {...(as === undefined ? {} : { as })}
        footer={<BottomCTA primaryAction={primaryAction} {...(secondaryAction === undefined ? {} : { secondaryAction })} />}>
        <Stack gap={completionScreenRecipe.gap}>
          <Result {...outcome} className="hjm-completion-screen__outcome" {...(icon === undefined ? {} : { icon })} />
          {children}
        </Stack>
      </ScreenLayout>
      {celebration === undefined ? null : <div className="hjm-completion-screen__celebration" aria-hidden="true" inert>{celebration}</div>}
    </div>
  );
}
