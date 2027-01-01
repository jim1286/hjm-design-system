import { type ScrollMetrics } from '@hjmds/design-contracts/scroll-progress';
import { type ProgressProps } from './feedback.js';
export type ScrollProgressProps = Omit<ProgressProps, 'value' | 'max'> & Readonly<{
    label: string;
    metrics: ScrollMetrics;
}>;
/**
 * Host supplies logical metrics from its ScrollView; no competing gesture responder.
 * @deprecated Use the host's own scroll bar for position and `Progress` for work done (2027-01-01). Kept until the next major.
 */
export declare function ScrollProgress({ metrics, ...props }: ScrollProgressProps): import("react").JSX.Element;
//# sourceMappingURL=scroll-progress.d.ts.map