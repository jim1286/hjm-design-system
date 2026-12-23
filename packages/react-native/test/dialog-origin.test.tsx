import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { Animated, Modal } from 'react-native';
import { afterEach, expect, it, vi } from 'vitest';
import { Dialog } from '../src/overlays.js';
import { HjmNativeProvider } from '../src/provider.js';
import { dialogRecipe } from '@hjmds/design-contracts/recipes';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let tree: ReactTestRenderer | undefined;
afterEach(() => { act(() => tree?.unmount()); tree = undefined; vi.useRealTimers(); vi.restoreAllMocks(); });
const origin = { x: 20, y: 80, width: 100, height: 44 };
const boundary = () => tree!.root.find(node => node.props.role === 'dialog');
// The plain entrance only scales in place; travel means moving out of the origin.
const travel = () => (Object.assign({}, ...boundary().props.style).transform ?? []).filter((step: object) => !('scale' in step));
it('uses actual modal window measurements and keeps the canonical named modal and close action', () => {
 const onOpenChange = vi.fn();
 const measureInWindow = vi.fn((callback: (x: number, y: number, width: number, height: number) => void) => callback(100, 200, 320, 300));
 act(() => { tree = create(<HjmNativeProvider reducedMotion={false}><Dialog open title="Edit" closeLabel="Close" motionOrigin={origin} onOpenChange={onOpenChange}/></HjmNativeProvider>, { createNodeMock: () => ({ measureInWindow }) }); });
 act(() => tree!.root.findByType(Modal).props.onShow({}));
 expect(measureInWindow).toHaveBeenCalledOnce();
 act(() => boundary().props.onLayout({ nativeEvent: { layout: { width: 320, height: 300 } } }));
 const transforms = Object.assign({}, ...boundary().props.style).transform;
 expect(transforms[0].translateX.configuration.outputRange).toEqual([-190, 0]);
 expect(transforms[1].translateY.configuration.outputRange).toEqual([-248, 0]);
 expect(transforms[2].scaleX.configuration.outputRange).toEqual([0.3125, 1]);
 // Around the card and beside the backdrop: iOS hides only the siblings of the view that says it.
 expect(tree!.root.findAllByProps({ accessibilityViewIsModal: true }).some(node => node.findAllByProps({ role: 'dialog' }).length > 0)).toBe(true);
 act(() => boundary().props.onLayout({ nativeEvent: { layout: { width: 320, height: 360 } } }));
 expect(travel()).toEqual([]);
 act(() => tree!.root.findByType(Modal).props.onRequestClose());
 expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false, { reason: 'back' });
});
it('falls back if measurement never returns and ignores the late callback', () => {
 vi.useFakeTimers(); const timing = vi.spyOn(Animated, 'timing'); let measured: ((...args: number[]) => void) | undefined;
 act(() => { tree = create(<HjmNativeProvider reducedMotion={false}><Dialog defaultOpen title="Edit" closeLabel="Close" motionOrigin={origin}/></HjmNativeProvider>, { createNodeMock: () => ({ measureInWindow: (callback: typeof measured) => { measured = callback; } }) }); });
 act(() => tree!.root.findByType(Modal).props.onShow({}));
 expect(timing).not.toHaveBeenCalled();
 act(() => { vi.advanceTimersByTime(dialogRecipe.transition.enter.duration); });
 const started = timing.mock.calls.length;
 expect(started).toBeGreaterThan(0);
 expect(travel()).toEqual([]);
 act(() => measured?.(100, 200, 320, 300));
 expect(timing).toHaveBeenCalledTimes(started);
});
it('does not measure or move the modal under reduced motion', () => {
 const measureInWindow = vi.fn();
 act(() => { tree = create(<HjmNativeProvider reducedMotion><Dialog defaultOpen title="Static" closeLabel="Close" motionOrigin={origin}/></HjmNativeProvider>, { createNodeMock: () => ({ measureInWindow }) }); });
 act(() => tree!.root.findByType(Modal).props.onShow({}));
 expect(measureInWindow).not.toHaveBeenCalled();
 expect(travel()).toEqual([]);
});
it('measures where the card stands on every opening, not where the last one left it', () => {
 vi.spyOn(Animated, 'timing').mockImplementation((value, config) => ({ start: (done?: (result: { finished: boolean }) => void) => { (value as Animated.Value).setValue(config.toValue as number); done?.({ finished: true }); }, stop() {}, reset() {} }) as never);
 // The host reports the card with the transform it currently carries, as `measureInWindow` does.
 const measureInWindow = vi.fn((callback: (x: number, y: number, width: number, height: number) => void) => travel().length ? callback(20, 80, 100, 44) : callback(100, 200, 320, 300));
 const view = (open: boolean) => <HjmNativeProvider reducedMotion={false}><Dialog open={open} title="Edit" closeLabel="Close" motionOrigin={origin}/></HjmNativeProvider>;
 act(() => { tree = create(view(true), { createNodeMock: () => ({ measureInWindow }) }); });
 for (let opening = 0; opening < 3; opening += 1) {
  act(() => tree!.root.findByType(Modal).props.onShow({}));
  expect(travel()[0].translateX.configuration.outputRange).toEqual([-190, 0]);
  const dismissed = tree!.root.findByType(Modal).props.onDismiss;
  act(() => tree!.update(view(false)));
  act(() => dismissed?.());
  act(() => tree!.update(view(true)));
 }
});
