import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { HjmProvider } from '../src/provider.js';
import { ImageViewer } from '../src/image-viewer.js';
import '../src/styles.css';
let host: HTMLDivElement, root: Root;
beforeEach(() => { host = document.createElement('div'); document.body.append(host); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });
const items = [{ id: 'a', uri: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20"/>', label: 'Photo A' }, { id: 'b', uri: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="20" height="40"/>', label: 'Photo B' }];
function Fixture() {
  const [open, setOpen] = useState(false);
  return <HjmProvider><button onClick={() => setOpen(true)}>Open photo</button><ImageViewer open={open} onClose={() => setOpen(false)} items={items}
    actions={<button type="button">Report photo</button>}
    closeLabel="Close" previousLabel="Previous" nextLabel="Next" loadingLabel="Loading" errorLabel="Failed" retryLabel="Retry" /></HjmProvider>;
}
it('fills a black viewport, preserves image ratio, resets zoom on page changes and restores focus on Escape', async () => {
  await act(async () => root.render(<Fixture />));
  const opener = host.querySelector('button')!; opener.focus(); await act(async () => opener.click());
  const dialog = document.querySelector<HTMLElement>('[role="dialog"]')!;
  expect(dialog.getBoundingClientRect().width).toBe(window.innerWidth);
  expect(dialog.getBoundingClientRect().height).toBe(window.innerHeight);
  expect(getComputedStyle(dialog).backgroundColor).toBe('rgb(0, 0, 0)');
  expect(document.activeElement?.getAttribute('aria-label')).toBe('Close');
  expect(dialog.querySelector('.hjm-image-viewer__actions')?.textContent).toBe('Report photo');
  expect(document.querySelectorAll('img').length).toBe(1);
  expect(getComputedStyle(dialog.querySelector('img')!).objectFit).toBe('contain');
  const stage = dialog.querySelector('.hjm-image-viewer__stage')!;
  await act(async () => stage.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })));
  expect(dialog.querySelector<HTMLElement>('.hjm-image-viewer__image')!.style.transform).toContain('scale(2)');
  const next = dialog.querySelector<HTMLButtonElement>('[aria-label="Next"]')!; next.focus();
  await act(async () => next.click());
  expect(dialog.querySelector('img')!.alt).toBe('Photo B');
  expect(dialog.querySelector<HTMLElement>('.hjm-image-viewer__image')!.style.transform).toContain('scale(1)');
  expect(next.getAttribute('aria-disabled')).toBe('true');
  // The press that reached the last photo keeps its focus instead of dropping it out of the dialog.
  expect(document.activeElement).toBe(next);
  await act(async () => next.click());
  expect(dialog.querySelector('img')!.alt).toBe('Photo B');
  await act(async () => document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
  await act(async () => { await Promise.resolve(); });
  await expect.poll(() => document.querySelector('[role="dialog"]')).toBeNull();
  expect(document.activeElement).toBe(opener);
});

it('tells the photo each session starts at, then only a change', async () => {
  const onIndexChange = vi.fn();
  const show = (open: boolean, photos = items) => act(async () => root.render(<HjmProvider><ImageViewer open={open} onClose={() => undefined} items={photos} onIndexChange={onIndexChange}
    closeLabel="Close" previousLabel="Previous" nextLabel="Next" loadingLabel="Loading" errorLabel="Failed" retryLabel="Retry" /></HjmProvider>));
  const next = () => act(async () => document.querySelector<HTMLButtonElement>('[aria-label="Next"]')!.click());
  await show(true); await next();
  await show(true, [...items, { ...items[0]!, id: 'c', label: 'Photo C' }]);
  expect(onIndexChange.mock.calls).toEqual([[0], [1], [0]]);
  await next(); await show(false); await show(true);
  expect(onIndexChange.mock.calls).toEqual([[0], [1], [0], [1], [0]]);
});

it('tells the owner once that it is gone, after focus went back', async () => {
  let focused: Element | null = null;
  const onDismissComplete = vi.fn(() => { focused = document.activeElement; });
  const show = (open: boolean) => act(async () => root.render(<HjmProvider><button>Opener</button><ImageViewer open={open} onClose={() => undefined} items={items} onDismissComplete={onDismissComplete}
    closeLabel="Close" previousLabel="Previous" nextLabel="Next" loadingLabel="Loading" errorLabel="Failed" retryLabel="Retry" /></HjmProvider>));
  await show(false);
  const opener = host.querySelector('button')!; opener.focus();
  await show(true); await show(false);
  await expect.poll(() => onDismissComplete.mock.calls.length).toBe(1);
  expect(document.querySelector('[role="dialog"]')).toBeNull();
  expect(focused).toBe(opener);
});

// 2026-10-30 user request (a default for every product): pulling an unzoomed photo down by touch closes the viewer.
it('closes on a long downward touch pull, springs back from a short one and ignores mouse drags', async () => {
  await act(async () => root.render(<Fixture />));
  await act(async () => host.querySelector('button')!.click());
  const stage = document.querySelector<HTMLElement>('.hjm-image-viewer__stage')!;
  // Synthetic pointers are not active pointers, so capture would throw; the browser owns it for real touches.
  stage.setPointerCapture = () => undefined;
  const drag = async (pointerType: string, from: number, to: number, ms: number) => {
    const at = (type: string, y: number, timeStamp: number) => {
      const event = new PointerEvent(type, { bubbles: true, pointerId: 7, pointerType, clientX: 50, clientY: y });
      Object.defineProperty(event, 'timeStamp', { value: timeStamp });
      return event;
    };
    // React reads a zero timeStamp as "now", so the synthetic clock starts at 1.
    await act(async () => stage.dispatchEvent(at('pointerdown', from, 1)));
    await act(async () => stage.dispatchEvent(at('pointermove', to, 1 + ms)));
    await act(async () => stage.dispatchEvent(at('pointerup', to, 1 + ms)));
  };
  await drag('touch', 100, 160, 400);
  expect(document.querySelector('[role="dialog"]')).not.toBeNull();
  expect(document.querySelector<HTMLElement>('.hjm-image-viewer__image')!.style.transform).toContain('translate(0px, 0px)');
  await drag('mouse', 100, 400, 400);
  expect(document.querySelector('[role="dialog"]')).not.toBeNull();
  await drag('touch', 100, 300, 400);
  await expect.poll(() => document.querySelector('[role="dialog"]')).toBeNull();
});
