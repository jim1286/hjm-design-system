import { resolveScrollProgress, type ScrollMetrics } from '@hjmds/design-contracts/scroll-progress';
import { Progress, type ProgressProps } from './feedback.js';
import { ProgressFollowsSource } from './internal/progress-fill.js';
export type ScrollProgressProps = Omit<ProgressProps,'value'|'max'> & Readonly<{label:string;metrics:ScrollMetrics}>;
/**
 * Host supplies logical metrics from its ScrollView; no competing gesture responder.
 * @deprecated Use the host's own scroll bar for position and `Progress` for work done (2027-01-01). Kept until the next major.
 */
export function ScrollProgress({metrics,...props}:ScrollProgressProps){return <ProgressFollowsSource.Provider value={true}><Progress {...props} value={resolveScrollProgress(metrics)} max={1}/></ProgressFollowsSource.Provider>;}
