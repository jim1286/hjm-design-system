import { type ProgressiveBlurDescriptor } from '@hjmds/design-contracts/progressive-blur';
export type ProgressiveBlurProps = Readonly<{
    descriptor: ProgressiveBlurDescriptor;
}>;
/**
 * Place after the content inside a positioned, clipped host. Never wrap content.
 * @deprecated Use the scroll edge `ScreenLayout` draws (2027-01-01): stacked backdrop filters cost frames. Kept until the next major.
 */
export declare function ProgressiveBlur({ descriptor }: ProgressiveBlurProps): import("react").JSX.Element | null;
//# sourceMappingURL=progressive-blur.d.ts.map