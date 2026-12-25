import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { expect, it, vi } from 'vitest';
const svg = vi.hoisted(() => ({ broken: false }));
vi.mock('react-native-svg', async (importOriginal) => {
  const { createElement, forwardRef, useImperativeHandle } = await import('react');
  const Svg = forwardRef((props: Record<string, unknown>, ref) => {
    useImperativeHandle(ref, () => ({ toDataURL: (done: (base64: string) => void) => { if (svg.broken) throw new Error('native_export'); done('cG5n'); } }));
    return createElement('Svg', props, props.children as never);
  });
  const shape = (name: string) => (props: Record<string, unknown>) => createElement(name, props, props.children as never);
  return { ...(await importOriginal<Record<string, unknown>>()), default: Svg, Path: shape('Path'), Rect: shape('Rect'), Circle: shape('Circle'), Defs: shape('Defs'), G: shape('G'), Mask: shape('Mask'), Pattern: shape('Pattern'), LinearGradient: shape('LinearGradient'), Stop: shape('Stop') };
});
import type { DrawingImage } from '@hjmds/design-contracts/components/drawing-editor';
import { DrawingEditor } from '../src/drawing-editor.js';
import { EditorScreen } from '../src/screen-flows.js';
import { HjmNativeProvider } from '../src/provider.js';
import { drawingEditorLabels as labels } from '../../../showcase/shared/drawing-editor.js';

function mount(save = vi.fn(async (_image: DrawingImage) => {})) {
  let tree!: ReactTestRenderer;
  act(() => { tree = create(<HjmNativeProvider><DrawingEditor labels={labels} cropPreview="circle" onSave={save} onCancel={() => {}} /></HjmNativeProvider>); });
  const stage = tree.root.find(node => node.props.style?.minHeight === 160 && !!node.props.onLayout);
  act(() => stage.props.onLayout({ nativeEvent: { layout: { width: 320, height: 320 } } }));
  return tree;
}
function canvas(tree: ReactTestRenderer) { return tree.root.find(node => node.props.testID === 'drawing-editor-canvas' && !!node.props.onResponderGrant); }
function draw(tree: ReactTestRenderer) {
  act(() => canvas(tree).props.onResponderGrant({ nativeEvent: { identifier: 1, locationX: 20, locationY: 30 } }));
  act(() => canvas(tree).props.onResponderMove({ nativeEvent: { identifier: 1, locationX: 80, locationY: 90 } }));
  act(() => canvas(tree).props.onResponderEnd({ nativeEvent: { identifier: 1 } }));
}
// Strokes on the drawing canvas only; the Lucide tool icons are round-capped SVG too.
const ink = (tree: ReactTestRenderer) => canvas(tree).findAll(node => typeof node.type === 'string' && node.props.strokeLinecap === 'round');

it('keeps the owning finger and supports undo without yielding a vertical stroke', () => {
  const tree = mount();
  expect(canvas(tree).props.onResponderTerminationRequest()).toBe(false);
  act(() => canvas(tree).props.onResponderGrant({ nativeEvent: { identifier: 1, locationX: 20, locationY: 30 } }));
  act(() => canvas(tree).props.onResponderMove({ nativeEvent: { identifier: 2, locationX: 200, locationY: 200 } }));
  act(() => canvas(tree).props.onResponderEnd({ nativeEvent: { identifier: 2 } }));
  expect(tree.root.findByType(EditorScreen).props.submit.disabled).toBe(true);
  act(() => canvas(tree).props.onResponderEnd({ nativeEvent: { identifier: 1 } }));
  expect(ink(tree)).toHaveLength(1);
  expect(ink(tree)[0]!.props.d).not.toContain('160.0');
  act(() => tree.root.find(node => node.props.label === labels.undo && !!node.props.onPress).props.onPress());
  expect(ink(tree)).toHaveLength(0);
  expect(tree.root.findByType(EditorScreen).props.submit.disabled).toBe(true);
  act(() => tree.unmount());
});
it('tells the product whether there is a drawing to lose, by the same rule as its close button', () => {
  const dirty = vi.fn();
  let tree!: ReactTestRenderer;
  act(() => { tree = create(<HjmNativeProvider><DrawingEditor labels={labels} onSave={async () => {}} onCancel={() => {}} onDirtyChange={dirty} /></HjmNativeProvider>); });
  const stage = tree.root.find(node => node.props.style?.minHeight === 160 && !!node.props.onLayout);
  act(() => stage.props.onLayout({ nativeEvent: { layout: { width: 320, height: 320 } } }));
  expect(dirty).not.toHaveBeenCalled();
  draw(tree); draw(tree);
  expect(dirty.mock.calls).toEqual([[true]]);
  expect(tree.root.findByType(EditorScreen).props.dirty).toBe(true);
  const undo = () => act(() => tree.root.find(node => node.props.label === labels.undo && !!node.props.onPress).props.onPress());
  undo();
  expect(dirty).toHaveBeenCalledTimes(1);
  undo();
  expect(dirty.mock.calls).toEqual([[true], [false]]);
  act(() => tree.unmount());
});
it('uses transparent ground for sticker drawing and returns a PNG', async () => {
  const save = vi.fn(async (_image: DrawingImage) => {});
  let tree!: ReactTestRenderer;
  act(() => { tree = create(<HjmNativeProvider><DrawingEditor labels={labels} ground="transparent" onSave={save} onCancel={() => {}} /></HjmNativeProvider>); });
  const stage = tree.root.find(node => node.props.style?.minHeight === 160 && !!node.props.onLayout);
  act(() => stage.props.onLayout({ nativeEvent: { layout: { width: 320, height: 320 } } }));
  expect(tree.root.findByType(EditorScreen).props.submit.disabled).toBe(true);
  draw(tree);
  await act(async () => tree.root.findByType(EditorScreen).props.submit.onAction());
  expect(save).toHaveBeenCalledWith({ base64: 'cG5n', mimeType: 'image/png' });
  act(() => tree.unmount());
});

it('retains the picture after rejected upload and exports PNG through the supplied callback', async () => {
  const save = vi.fn(async (_image: DrawingImage) => {}); save.mockRejectedValueOnce(new Error('offline'));
  const tree = mount(save); draw(tree);
  await act(async () => tree.root.findByType(EditorScreen).props.submit.onAction());
  expect(ink(tree)).toHaveLength(1);
  expect(tree.root.findAll(node => node.props.title === labels.failed).length).toBeGreaterThan(0);
  await act(async () => tree.root.findByType(EditorScreen).props.submit.onAction());
  expect(save).toHaveBeenLastCalledWith({ base64: 'cG5n', mimeType: 'image/png' });
  act(() => tree.unmount());
});

it('exposes named actions and keeps undo usable in a dark RTL reduced-motion host', () => {
  let tree!: ReactTestRenderer;
  act(() => { tree = create(<HjmNativeProvider theme="dark" direction="rtl" reducedMotion><DrawingEditor labels={labels} onSave={async () => {}} onCancel={() => {}} /></HjmNativeProvider>); });
  const stage = tree.root.find(node => node.props.style?.minHeight === 160 && !!node.props.onLayout);
  act(() => stage.props.onLayout({ nativeEvent: { layout: { width: 320, height: 320 } } }));
  expect(canvas(tree).props.accessibilityLabel).toBe(labels.title);
  draw(tree);
  const undo = tree.root.find(node => node.props.accessibilityLabel === labels.undo && !!node.props.onPress);
  expect(undo.props.accessibilityState?.disabled).not.toBe(true);
  act(() => undo.props.onPress());
  expect(ink(tree)).toHaveLength(0);
  act(() => tree.unmount());
});

it('says why a save failed in the product\'s words, falls back to the shared copy and keeps the drawing', async () => {
  const save = vi.fn(async (_image: DrawingImage) => { throw new Error('too_large'); });
  const ui = (resolve?: (error: unknown) => string) => <HjmNativeProvider><DrawingEditor labels={labels} onSave={save} onCancel={() => {}} {...(resolve ? { resolveErrorMessage: resolve } : {})} /></HjmNativeProvider>;
  let tree!: ReactTestRenderer;
  act(() => { tree = create(ui()); });
  const stage = tree.root.find(node => node.props.style?.minHeight === 160 && !!node.props.onLayout);
  act(() => stage.props.onLayout({ nativeEvent: { layout: { width: 320, height: 320 } } }));
  draw(tree);
  const cases: [(error: unknown) => string, string][] = [[error => (error as Error).message === 'too_large' ? 'Too large' : '', 'Too large'], [() => ' ', labels.failed], [() => { throw new Error('x'); }, labels.failed]];
  for (const [resolve, copy] of cases) {
    act(() => tree.update(ui(resolve)));
    await act(async () => tree.root.findByType(EditorScreen).props.submit.onAction());
    expect(tree.root.findByType(EditorScreen).props.notice.props.title).toBe(copy);
    expect(ink(tree)).toHaveLength(1);
  }
  act(() => tree.unmount());
});

it('keeps its own export failure to the shared copy, hands only onSave\'s to the product and saves again after either', async () => {
  const save = vi.fn((_image: DrawingImage): Promise<void> => { throw new Error('sync'); }), resolve = vi.fn(() => 'Check network');
  let tree!: ReactTestRenderer;
  act(() => { tree = create(<HjmNativeProvider><DrawingEditor labels={labels} onSave={save} onCancel={() => {}} resolveErrorMessage={resolve} /></HjmNativeProvider>); });
  const stage = tree.root.find(node => node.props.style?.minHeight === 160 && !!node.props.onLayout);
  act(() => stage.props.onLayout({ nativeEvent: { layout: { width: 320, height: 320 } } }));
  draw(tree);
  const editor = () => tree.root.findByType(EditorScreen).props;
  svg.broken = true;
  try { await act(async () => editor().submit.onAction()); } finally { svg.broken = false; }
  expect(editor().notice.props.title).toBe(labels.failed);
  expect(save).not.toHaveBeenCalled(); expect(resolve).not.toHaveBeenCalled();
  expect(editor().submit.pending).toBe(false);
  await act(async () => editor().submit.onAction());
  expect(editor().notice.props.title).toBe('Check network');
  expect(save).toHaveBeenCalledOnce(); expect(resolve).toHaveBeenCalledOnce();
  expect(editor().submit.pending).toBe(false);
  expect(ink(tree)).toHaveLength(1);
  act(() => tree.unmount());
});
