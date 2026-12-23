import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { useState } from 'react';
import { Pressable } from 'react-native';
import { expect, it, vi } from 'vitest';
vi.mock('react-native-svg', async (importOriginal) => { const { View } = await import('react-native'); return { ...(await importOriginal<Record<string, unknown>>()), default: View, Defs: View, LinearGradient: View, Pattern: View, Rect: View, Stop: View }; });
import { ColorPicker, ColorSwatchPicker } from '../src/color-picker.js';
import { TextField } from '../src/inputs.js';
import { Slider } from '../src/slider.js';
import { SheetScrollOwnershipContext } from '../src/internal/sheet-body-scroll.js';
import { HjmNativeProvider } from '../src/provider.js';
import { colorPickerRecipe } from '@hjmds/design-contracts/components/color-picker';
const labels = { hex: 'HEX', hue: '색조', saturation: '채도', brightness: '밝기', opacity: '불투명도', invalid: '유효한 색을 입력하세요', presets: '추천 색' };
const area = (tree: ReactTestRenderer) => tree.root.find(node => node.props.accessibilityRole === 'adjustable' && node.props.accessibilityLabel === `${labels.brightness}, ${labels.saturation}` && !!node.props.onResponderGrant);
it('keeps an invalid HEX draft local, then commits a normalized corrected value', () => {
  const change = vi.fn(); let tree!: ReactTestRenderer;
  act(() => { tree = create(<HjmNativeProvider><ColorPicker label="색상" labels={labels} value="#123456" onValueChange={change} /></HjmNativeProvider>); });
  act(() => tree.root.findByType(TextField).props.onValueChange('invalid'));
  act(() => tree.root.findByType(TextField).props.onBlur());
  expect(change).not.toHaveBeenCalled(); expect(tree.root.findByType(TextField).props).toMatchObject({ invalid: true, accessibilityHint: labels.invalid });
  expect(JSON.stringify(tree.toJSON())).toContain(labels.invalid);
  act(() => tree.root.findByType(TextField).props.onValueChange('#ABC'));
  act(() => tree.root.findByType(TextField).props.onSubmitEditing());
  expect(change).toHaveBeenCalledWith('#aabbcc');
  act(() => tree.unmount());
});
it('edits HSV through the area and hue bar, keeping alpha and the hue through black', () => {
  const change = vi.fn(); let tree!: ReactTestRenderer;
  function Example() { return <ColorPicker label="색상" labels={labels} value="#ff000080" alpha onValueChange={change} />; }
  act(() => { tree = create(<HjmNativeProvider><Example /></HjmNativeProvider>); });
  act(() => area(tree).props.onLayout({ nativeEvent: { layout: { width: 200, height: 150 } } }));
  // The area never yields its touch to a parent scroll view.
  expect(area(tree).props.onResponderTerminationRequest()).toBe(false);
  act(() => area(tree).props.onResponderGrant({ nativeEvent: { locationX: 0, locationY: 150, touches: [] }, touchHistory: { touchBank: [], numberActiveTouches: 1, indexOfSingleActiveTouch: 0, mostRecentTimeStamp: 0 } }));
  expect(change).toHaveBeenLastCalledWith('#00000080');
  act(() => { tree.update(<HjmNativeProvider><ColorPicker label="색상" labels={labels} value="#00000080" alpha onValueChange={change} /></HjmNativeProvider>); });
  expect(tree.root.findAllByType(Slider)[0]!.props.value).toBe(0);
  act(() => area(tree).props.onAccessibilityAction({ nativeEvent: { actionName: 'increment' } }));
  expect(change).toHaveBeenLastCalledWith('#1a1a1a80');
  act(() => tree.root.findAllByType(Slider)[0]!.props.onValueChange(240));
  expect(change.mock.lastCall![0].slice(7)).toBe('80');
  act(() => tree.unmount());
});
it('blocks every editing path while disabled', () => {
  const change = vi.fn(); let tree!: ReactTestRenderer;
  act(() => { tree = create(<HjmNativeProvider><ColorPicker label="색상" labels={labels} value="#123456" disabled presets={['#f00']} onValueChange={change} /></HjmNativeProvider>); });
  act(() => tree.root.findAllByType(Slider)[0]!.props.onValueChange(255));
  act(() => tree.root.findByType(TextField).props.onValueChange('#abc'));
  act(() => tree.root.findByType(TextField).props.onSubmitEditing());
  expect(change).not.toHaveBeenCalled();
  expect(tree.root.findByType(TextField).props.disabled).toBe(true);
  act(() => tree.unmount());
});
it('keeps the hue and opacity gradients aligned with a left-to-right drag in RTL', () => {
  const change = vi.fn(); let tree!: ReactTestRenderer;
  act(() => { tree = create(<HjmNativeProvider direction="rtl"><ColorPicker label="색상" labels={labels} value="#ff000080" alpha onValueChange={change} /></HjmNativeProvider>); });
  const track = (label: string) => tree.root.find(node => node.props.accessibilityRole === 'adjustable' && node.props.accessibilityLabel === label && !!node.props.onResponderGrant);
  for (const label of [labels.hue, labels.opacity]) {
    act(() => track(label).props.onLayout({ nativeEvent: { layout: { width: colorPickerRecipe.bar.thumbDiameter + 100 } } }));
    act(() => track(label).props.onResponderGrant({ nativeEvent: { locationX: colorPickerRecipe.bar.thumbDiameter / 2 + 25 } }));
    act(() => track(label).props.onResponderRelease());
    expect(change).toHaveBeenLastCalledWith(label === labels.hue ? '#80ff0080' : '#ff000040');
  }
  act(() => tree.unmount());
});
it('selects one swatch with radio semantics and reports nothing for the current swatch', () => {
  const change = vi.fn(); let tree!: ReactTestRenderer;
  act(() => { tree = create(<HjmNativeProvider><ColorSwatchPicker label="펜 색" labelVisibility="hidden" layout="scroll" colors={['#333d4b', '#E03131', '#e03131']} value="#e03131" getColorLabel={color => `색 ${color}`} onValueChange={change} /></HjmNativeProvider>); });
  const radios = tree.root.findAllByType(Pressable).filter(node => node.props.accessibilityRole === 'radio');
  expect(radios.map(radio => radio.props.accessibilityLabel)).toEqual(['색 #333d4b', '색 #e03131']);
  expect(radios.map(radio => radio.props.accessibilityState.checked)).toEqual([false, true]);
  act(() => radios[1]!.props.onPress());
  act(() => radios[0]!.props.onPress());
  expect(change).toHaveBeenCalledExactlyOnceWith('#333d4b');
  act(() => tree.unmount());
});
it('reports a complete typed HEX without blur, keeps the text, and tells the owner when it is not a colour', () => {
  const change = vi.fn(); const validity = vi.fn(); let tree!: ReactTestRenderer;
  function Example() {
    const [value, setValue] = useState('#0090ff');
    return <ColorPicker label="색상" labels={labels} value={value} onDraftValidityChange={validity} onValueChange={next => { change(next); setValue(next); }} />;
  }
  act(() => { tree = create(<HjmNativeProvider><Example /></HjmNativeProvider>); });
  const field = () => tree.root.findByType(TextField).props;
  act(() => field().onValueChange('2288'));
  expect(validity).toHaveBeenLastCalledWith(false); expect(change).not.toHaveBeenCalled();
  act(() => field().onValueChange('228833'));
  expect(change).toHaveBeenLastCalledWith('#228833'); expect(validity).toHaveBeenLastCalledWith(true);
  expect(field().value).toBe('228833');
  act(() => field().onBlur());
  expect(field().value).toBe('#228833'); expect(change).toHaveBeenCalledTimes(1);
  act(() => tree.unmount());
});
it('keeps a Sheet from pulling while the area is touched', () => {
  const keepScroll = vi.fn(); let tree!: ReactTestRenderer;
  act(() => { tree = create(<HjmNativeProvider><SheetScrollOwnershipContext.Provider value={{ keepScroll }}><ColorPicker label="색상" labels={labels} value="#123456" onValueChange={() => undefined} /></SheetScrollOwnershipContext.Provider></HjmNativeProvider>); });
  act(() => area(tree).props.onTouchStartCapture());
  expect(keepScroll).toHaveBeenCalledOnce();
  act(() => tree.unmount());
});
// 2026-12-24: a landscape phone gave the area its full 4:3 height, and a white handle on a white bar had no visible rim.
it('caps the area height and outlines every handle', () => {
  let tree!: ReactTestRenderer;
  act(() => { tree = create(<HjmNativeProvider><ColorPicker label="색상" labels={labels} value="#ffffffff" alpha onValueChange={() => undefined} /></HjmNativeProvider>); });
  for (const [width, height] of [[324, 243], [500, 280], [381, 280]] as const) {
    act(() => area(tree).props.onLayout({ nativeEvent: { layout: { width, height } } }));
    expect(area(tree).props.style.height).toBe(height);
  }
  const outlines = tree.root.findAll(node => typeof node.type === 'string' && node.props.style?.borderColor === colorPickerRecipe.thumb.outlineColor);
  expect(outlines).toHaveLength(3);
  act(() => tree.unmount());
});
// 2026-12-24 reviews: columns chosen from a measured width switched without end. Yoga is not run here, so this holds that
// a measured width reaches the area's height and nothing else.
it('changes only the area height with the measured width', () => {
  let tree!: ReactTestRenderer;
  act(() => { tree = create(<HjmNativeProvider><ColorPicker label="색상" labels={labels} value="#0000ff80" alpha onValueChange={() => undefined} /></HjmNativeProvider>); });
  const styles = () => tree.root.findAll(node => typeof node.type === 'string').map(node => node.props.accessibilityLabel === `${labels.brightness}, ${labels.saturation}` ? { ...node.props.style, height: undefined } : node.props.style);
  const before = styles();
  for (const width of [254, 397, 615.99994, 616]) {
    act(() => area(tree).props.onLayout({ nativeEvent: { layout: { width, height: 200 } } }));
    expect(styles()).toEqual(before);
  }
  const handles = tree.root.findAll(node => typeof node.type === 'string' && node.props.style?.width === colorPickerRecipe.bar.thumbDiameter && typeof node.props.style?.left === 'string');
  expect(handles).toHaveLength(2);
  expect(Number.parseFloat(handles[0]!.props.style.left)).toBeCloseTo(100 * 240 / 360);
  expect(handles[0]!.props.style.marginLeft).toBeCloseTo(-colorPickerRecipe.bar.thumbDiameter * 240 / 360);
  act(() => tree.unmount());
});
