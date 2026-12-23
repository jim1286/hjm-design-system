import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { afterEach, expect, it, vi } from 'vitest';
import { Pressable } from 'react-native';
import { HjmNativeProvider } from '../src/provider.js';
import { Pagination } from '../src/pagination.js';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
export const paginationNativeActionCases = [{ componentId: "pagination" }] as const;

let renderer: ReactTestRenderer;
afterEach(() => { if (renderer) act(() => renderer.unmount()); });
it('keeps pages controlled, guards boundaries and pending requests, and reports reasons', () => {
  const change = vi.fn();
  const render = (page: number, disabled = false) => <HjmNativeProvider><Pagination label="Pages"
    descriptor={{ currentPage: page, totalPages: 20 }} labels={{ previous: 'Previous', next: 'Next' }}
    composeAccessibleName={({ page, current }) => `${current ? 'Current' : 'Go'} ${page}`}
    disabled={disabled} onPageChange={change} /></HjmNativeProvider>;
  act(() => { renderer = create(render(1)); });
  const press = (label: string) => act(() => renderer.root.findAllByType(Pressable).find(node => node.props.accessibilityLabel === label)!.props.onPress());
  press('Previous'); press('Current 1'); expect(change).not.toHaveBeenCalled();
  press('Next'); expect(change).toHaveBeenLastCalledWith(2, 'next');
  press('Go 20'); expect(change).toHaveBeenLastCalledWith(20, 'page');
  act(() => renderer.update(render(20, true)));
  change.mockClear(); press('Previous'); press('Next'); expect(change).not.toHaveBeenCalled();
  expect(renderer.root.findAllByType(Pressable).find(node => node.props.accessibilityLabel === 'Current 20')!.props.accessibilityState.selected).toBe(true);
  act(() => renderer.update(render(20)));
  press('Previous'); expect(change).toHaveBeenLastCalledWith(19, 'previous');
  change.mockClear(); press('Next'); expect(change).not.toHaveBeenCalled();
});

it('shows previous, the composed current page label and next when the total is unknown', () => {
  const change = vi.fn();
  const render = (page: number, hasNext: boolean) => <HjmNativeProvider><Pagination label="Result pages"
    descriptor={{ currentPage: page, hasNext }} labels={{ previous: 'Previous results', next: 'Next results' }}
    composeCurrentPageLabel={({ page }) => `Page ${page}`} onPageChange={change} /></HjmNativeProvider>;
  act(() => { renderer = create(render(1, true)); });
  const buttons = () => renderer.root.findAllByType(Pressable);
  const press = (label: string) => act(() => buttons().find(node => node.props.accessibilityLabel === label)!.props.onPress());
  // Only the two steps are buttons; the current page is a selected text label.
  expect(buttons().map(node => node.props.accessibilityLabel)).toEqual(['Previous results', 'Next results']);
  const pageLabel = renderer.root.find(node => node.props.accessibilityLabel === 'Page 1' && node.props.accessibilityRole === 'text');
  expect(pageLabel.props.accessibilityState).toEqual({ selected: true });
  press('Previous results'); expect(change).not.toHaveBeenCalled();
  press('Next results'); expect(change).toHaveBeenLastCalledWith(2, 'next');
  act(() => renderer.update(render(4, false)));
  change.mockClear(); press('Next results'); expect(change).not.toHaveBeenCalled();
  press('Previous results'); expect(change).toHaveBeenLastCalledWith(3, 'previous');
  expect(buttons().find(node => node.props.accessibilityLabel === 'Next results')!.props.accessibilityState.disabled).toBe(true);
});

it('drops sibling pages instead of wrapping Next onto a second row', () => {
  act(() => { renderer = create(<HjmNativeProvider><Pagination label="Pages" testID="pages"
    descriptor={{ currentPage: 4, totalPages: 16 }} labels={{ previous: 'Previous', next: 'Next' }}
    composeAccessibleName={({ page }) => `Go ${page}`} onPageChange={() => {}} /></HjmNativeProvider>); });
  const names = () => renderer.root.findAllByType(Pressable).map(node => node.props.accessibilityLabel);
  const layout = (width: number) => act(() => renderer.root.findAll(node => node.props.testID === 'pages' && node.props.onLayout)[0]!.props.onLayout({ nativeEvent: { layout: { width } } }));
  layout(370);
  expect(names()).toEqual(['Previous', 'Go 1', 'Go 4', 'Go 16', 'Next']);
  layout(700);
  expect(names()).toEqual(['Previous', 'Go 1', 'Go 2', 'Go 3', 'Go 4', 'Go 5', 'Go 16', 'Next']);
});

// React Native delivers a screen reader's activate on a Pressable as its click, which runs onPress unless the
// Pressable is disabled. The contract's activate action therefore needs each control to be its own named,
// focusable button carrying that handler; the host dispatch itself is not simulated here.
it('exposes every step and page as a named button whose activation changes the page', () => {
  const change = vi.fn();
  const render = (page: number, disabled = false) => <HjmNativeProvider><Pagination label="Pages"
    descriptor={{ currentPage: page, totalPages: 3 }} labels={{ previous: 'Previous', next: 'Next' }}
    composeAccessibleName={({ page }) => `Go ${page}`} disabled={disabled} onPageChange={change} /></HjmNativeProvider>;
  act(() => { renderer = create(render(2)); });
  const controls = () => renderer.root.findAllByType(Pressable);
  const activate = () => controls().map(node => {
    expect(node.props.accessibilityRole).toBe('button');
    expect(node.props.accessible).not.toBe(false);
    expect(node.props.accessibilityState.disabled).toBe(Boolean(node.props.disabled));
    change.mockClear();
    if (!node.props.disabled) act(() => node.props.onPress());
    return [node.props.accessibilityLabel, node.props.accessibilityState.selected, change.mock.calls[0] ?? null];
  });
  expect(activate()).toEqual([
    ['Previous', false, [1, 'previous']],
    ['Go 1', false, [1, 'page']],
    ['Go 2', true, null],
    ['Go 3', false, [3, 'page']],
    ['Next', false, [3, 'next']],
  ]);
  // An accessible ancestor would swallow the buttons into one focus target and leave nothing to activate.
  for (const node of controls()) {
    for (let parent = node.parent; parent; parent = parent.parent) expect(parent.props.accessible).not.toBe(true);
  }
  act(() => renderer.update(render(1)));
  expect(controls()[0]!.props.disabled).toBe(true);
  act(() => renderer.update(render(2, true)));
  expect(controls().every(node => node.props.disabled === true && node.props.accessibilityState.disabled === true)).toBe(true);
});
