import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { DrawingImage } from '@hjmds/design-contracts/components/drawing-editor';
import { DrawingEditor } from '../src/drawing-editor.js';
import { HjmProvider } from '../src/provider.js';
import { drawingEditorLabels as labels } from '../../../showcase/shared/drawing-editor.js';
let host: HTMLDivElement, root: Root;
beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement('div'); host.style.width = '400px'; document.body.append(host); root = createRoot(host);
  // Synthetic pointer events exercise ownership; the browser has no hardware pointer to capture for them.
  vi.spyOn(SVGElement.prototype, 'setPointerCapture').mockImplementation(() => {});
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.restoreAllMocks(); });
const canvas = () => host.querySelector<SVGSVGElement>('[data-testid="drawing-editor-canvas"]')!;
const button = (label: string) => [...host.querySelectorAll<HTMLButtonElement>('button')].find(node => (node.getAttribute('aria-label') ?? node.textContent?.trim()) === label)!;
async function draw() {
  await act(async () => {
    const box = canvas().getBoundingClientRect();
    canvas().dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1, button: 0, clientX: box.x + 20, clientY: box.y + 30 }));
    canvas().dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerId: 1, clientX: box.x + 80, clientY: box.y + 90 }));
    canvas().dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1 }));
  });
}
it('preserves a failed drawing and retries with a real JPEG excluding the crop overlay', async () => {
  const save = vi.fn(async (_image: DrawingImage) => {}); save.mockRejectedValueOnce(new Error('offline'));
  await act(async () => root.render(<HjmProvider><DrawingEditor labels={labels} cropPreview="circle" onSave={save} onCancel={() => {}} /></HjmProvider>));
  expect(button(labels.save).disabled).toBe(true);
  await draw();
  expect(canvas().querySelectorAll('path')).toHaveLength(1);
  await act(async () => button(labels.save).click());
  await vi.waitFor(() => expect(save).toHaveBeenCalledOnce());
  expect(host.textContent).toContain(labels.failed);
  expect(canvas().querySelectorAll('path')).toHaveLength(1);
  expect(canvas().querySelector('circle')).toBeNull();
  await act(async () => button(labels.save).click());
  await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(2));
  expect(save.mock.calls[1]?.[0]).toMatchObject({ mimeType: 'image/jpeg', base64: expect.stringMatching(/^\/9j\//) });
});
it('undo and redo restore the same stroke', async () => {
  await act(async () => root.render(<HjmProvider><DrawingEditor labels={labels} onSave={async () => {}} onCancel={() => {}} /></HjmProvider>));
  await draw();
  await act(async () => button(labels.undo).click()); expect(canvas().querySelectorAll('path')).toHaveLength(0);
  expect(button(labels.save).disabled).toBe(true);
  await act(async () => button(labels.redo).click()); expect(canvas().querySelectorAll('path')).toHaveLength(1);
});
it('exports transparent sticker drawings as PNG without the checkerboard', async () => {
  const save = vi.fn(async (_image: DrawingImage) => {});
  await act(async () => root.render(<HjmProvider><DrawingEditor labels={labels} ground="transparent" onSave={save} onCancel={() => {}} /></HjmProvider>));
  expect(button(labels.save).disabled).toBe(true);
  await draw();
  await act(async () => button(labels.save).click());
  await vi.waitFor(() => expect(save).toHaveBeenCalledOnce());
  expect(save.mock.calls[0]?.[0]).toMatchObject({ mimeType: 'image/png', base64: expect.stringMatching(/^iVBOR/) });
  const image = new Image();
  image.src = `data:image/png;base64,${save.mock.calls[0]![0].base64}`;
  await image.decode();
  const pixels = document.createElement('canvas'); pixels.width = image.width; pixels.height = image.height;
  const ctx = pixels.getContext('2d')!; ctx.drawImage(image, 0, 0);
  expect(ctx.getImageData(0, 0, 1, 1).data[3]).toBe(0);
});
it('exposes named controls and retains drawing in a dark RTL reduced-motion host', async () => {
  await act(async () => root.render(<HjmProvider theme="dark" direction="rtl" reducedMotion><DrawingEditor labels={labels} onSave={async () => {}} onCancel={() => {}} /></HjmProvider>));
  expect(canvas().getAttribute('role')).toBe('img');
  expect(canvas().getAttribute('aria-label')).toBe(labels.title);
  expect(button(labels.undo).getAttribute('aria-disabled')).toBe('true');
  await draw();
  expect(button(labels.undo).hasAttribute('aria-disabled')).toBe(false);
  button(labels.undo).focus();
  expect(document.activeElement).toBe(button(labels.undo));
  await act(async () => button(labels.undo).click());
  expect(canvas().querySelectorAll('path')).toHaveLength(0);
  // Undoing the last stroke turns undo off, redoing it turns redo off: each keeps the focus of its own press.
  expect(button(labels.undo).getAttribute('aria-disabled')).toBe('true');
  expect(document.activeElement).toBe(button(labels.undo));
  button(labels.redo).focus(); await act(async () => button(labels.redo).click());
  expect(button(labels.redo).getAttribute('aria-disabled')).toBe('true');
  expect(document.activeElement).toBe(button(labels.redo));
  button(labels.clear).focus(); await act(async () => button(labels.clear).click());
  expect(button(labels.clear).getAttribute('aria-disabled')).toBe('true');
  expect(document.activeElement).toBe(button(labels.clear));
});

it('says why a save failed in the product\'s words, falls back to the shared copy and keeps the drawing', async () => {
  const save = vi.fn(async (_image: DrawingImage) => { throw new Error('too_large'); });
  const render = (resolve?: (error: unknown) => string) => act(async () => root.render(<HjmProvider><DrawingEditor labels={labels} onSave={save} onCancel={() => {}} {...(resolve ? { resolveErrorMessage: resolve } : {})} /></HjmProvider>));
  await render(); await draw();
  const cases: [(error: unknown) => string, string][] = [[error => (error as Error).message === 'too_large' ? 'Too large' : '', 'Too large'], [() => ' ', labels.failed], [() => { throw new Error('x'); }, labels.failed]];
  for (const [resolve, copy] of cases) {
    await render(resolve);
    const calls = save.mock.calls.length;
    await act(async () => button(labels.save).click());
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(calls + 1));
    await vi.waitFor(() => expect(host.textContent).toContain(copy));
    expect(host.textContent).not.toContain('too_large');
    expect(canvas().querySelectorAll('path')).toHaveLength(1);
  }
});

it('keeps its own export failure to the shared copy, hands only onSave\'s to the product and saves again after either', async () => {
  const save = vi.fn((_image: DrawingImage): Promise<void> => { throw new Error('sync'); }), resolve = vi.fn(() => 'Check network');
  await act(async () => root.render(<HjmProvider><DrawingEditor labels={labels} onSave={save} onCancel={() => {}} resolveErrorMessage={resolve} /></HjmProvider>));
  await draw();
  const context = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  await act(async () => button(labels.save).click());
  await vi.waitFor(() => expect(host.textContent).toContain(labels.failed));
  expect(save).not.toHaveBeenCalled(); expect(resolve).not.toHaveBeenCalled();
  context.mockRestore();
  await act(async () => button(labels.save).click());
  await vi.waitFor(() => expect(host.textContent).toContain('Check network'));
  expect(save).toHaveBeenCalledOnce(); expect(resolve).toHaveBeenCalledOnce();
  expect(button(labels.save).disabled).toBe(false);
  expect(canvas().querySelectorAll('path')).toHaveLength(1);
});
