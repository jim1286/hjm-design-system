import { type ScrollMetrics } from '@hjmds/design-contracts/scroll-progress';
import { type ProgressProps } from './feedback.js';
export type ScrollProgressProps = Omit<ProgressProps, 'value' | 'max'> & Readonly<{
    metrics: ScrollMetrics;
}>;
/**
 * Existing Progress owns its accessible name, range and visual presentation. The value already follows the scroll, so easing towards it would trail the finger.
 * @deprecated Use the host's own scroll bar for position and `Progress` for work done (2027-01-01). Kept until the next major.
 */
export declare function ScrollProgress({ metrics, className, ...props }: ScrollProgressProps): import("react").JSX.Element;
/** Pass an actual vertical scroll host; never implicitly attach to window. */
export declare function useScrollMetrics(host: HTMLElement | null): ScrollMetrics;
//# sourceMappingURL=scroll-progress.d.ts.map