"use client";

import {
  isPaginationOpenEndedDescriptor,
  paginationDescriptorDefaults,
  resolvePaginationDescriptor,
  resolvePaginationOpenEndedDescriptor,
  type ComposePaginationAccessibleName,
  type ComposePaginationCurrentPageLabel,
  type PaginationChangeHandler,
  type PaginationDescriptor,
  type PaginationLabels,
  type PaginationOpenEndedDescriptor,
} from "@hjmds/design-contracts/components/pagination";
import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState, type HTMLAttributes } from "react";
import { classNames } from "./internal.js";
import type { HjmCompositionStyleProp } from "./composition-style.js";
import { ChevronLeft, ChevronRight, Ellipsis } from "lucide";
import { LucideGlyph } from "./internal/lucide-glyph.js";

/**
 * Bounded results pass a total and `composeAccessibleName` for the numbered window; open-ended results pass
 * `hasNext` and `composeCurrentPageLabel` for previous / current page label / next.
 */
export type PaginationProps = Omit<HTMLAttributes<HTMLElement>, "children"> &
  Readonly<{
    label: string;
    labels: PaginationLabels;
    onPageChange: PaginationChangeHandler;
    /** Canonical layout-only placement on the root element. Controlled visual keys are excluded. */
    layoutStyle?: HjmCompositionStyleProp;
  }> &
  (
    | Readonly<{
        descriptor: PaginationDescriptor;
        composeAccessibleName: ComposePaginationAccessibleName;
        composeCurrentPageLabel?: never;
      }>
    | Readonly<{
        descriptor: PaginationOpenEndedDescriptor;
        composeCurrentPageLabel: ComposePaginationCurrentPageLabel;
        composeAccessibleName?: never;
      }>
  );

export const Pagination = forwardRef<HTMLElement, PaginationProps>(
  function Pagination(
    {
      label,
      descriptor,
      labels,
      composeAccessibleName,
      composeCurrentPageLabel,
      onPageChange,
      className,
      layoutStyle,
      onFocusCapture,
      onBlurCapture,
      ...props
    },
    ref,
  ) {
    if (label.trim().length === 0) throw new TypeError("Pagination label must not be empty");
    // The resolvers validate that the matching composer is a function, so a mismatched pair fails loudly.
    const openEnded = isPaginationOpenEndedDescriptor(descriptor)
      ? resolvePaginationOpenEndedDescriptor(descriptor, {
          labels,
          composeCurrentPageLabel: composeCurrentPageLabel as ComposePaginationCurrentPageLabel,
        })
      : null;
    // Sibling pages given up so the row stays on one line, as Native does. The window is widest one page away from
    // collapsing ("1 2 3 4 5 … 16"), so on a phone width only some pages wrapped and dropped Next onto its own line.
    const requested = openEnded ? 0 : (descriptor as PaginationDescriptor).siblingCount ?? paginationDescriptorDefaults.siblingCount;
    const windowKey = JSON.stringify(descriptor);
    const [fit, setFit] = useState({ key: windowKey, dropped: 0 });
    // Another page or total has another row width, so it starts from the full window again.
    const dropped = fit.key === windowKey ? fit.dropped : 0;
    const root = useRef<HTMLElement>(null);
    useImperativeHandle(ref, () => root.current!, []);
    // Every commit: whether the row still wraps depends on what that commit drew. Settles before paint.
    useLayoutEffect(() => {
      const list = root.current?.querySelector(":scope > ul");
      const first = list?.firstElementChild as HTMLElement | null | undefined, last = list?.lastElementChild as HTMLElement | null | undefined;
      if (first && last && last.offsetTop > first.offsetTop && dropped < requested) setFit({ key: windowKey, dropped: dropped + 1 });
    });
    useLayoutEffect(() => {
      const node = root.current;
      if (!node || typeof ResizeObserver === "undefined") return;
      let width = node.getBoundingClientRect().width;
      const observer = new ResizeObserver(() => {
        const next = node.getBoundingClientRect().width;
        // A narrower row re-checks the wrap; a wider one may have room for the full window again.
        if (next !== width) setFit(current => ({ ...current, dropped: next > width ? 0 : current.dropped }));
        width = next;
      });
      observer.observe(node);
      return () => observer.disconnect();
    }, []);
    const resolved = openEnded ?? resolvePaginationDescriptor(dropped === 0 ? descriptor as PaginationDescriptor : { ...descriptor as PaginationDescriptor, siblingCount: requested - dropped }, {
      labels,
      composeAccessibleName: composeAccessibleName as ComposePaginationAccessibleName,
    });
    const focusedButton = useRef<HTMLElement | null>(null);
    const currentButton = useRef<HTMLButtonElement>(null);
    useLayoutEffect(() => {
      // A smaller result set or moved page window can remove the focused numbered button.
      if (focusedButton.current && !focusedButton.current.isConnected && document.activeElement === document.body) {
        currentButton.current?.focus();
      }
    });
    // Preserve focus when a page change reaches a boundary; aria-disabled buttons
    // remain reachable but their activation is guarded below.
    return (
      <nav
        {...props}
        style={{ ...props.style, ...layoutStyle }}
        ref={root}
        className={classNames("hjm-pagination", className)}
        aria-label={label}
        onFocusCapture={(event) => { focusedButton.current = event.target; onFocusCapture?.(event); }}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) focusedButton.current = null;
          onBlurCapture?.(event);
        }}
      >
        <ul className="hjm-pagination__list">
          <li>
            <button
              type="button"
              className="hjm-pagination__item hjm-pagination__previous"
              aria-label={resolved.labels.previous}
              aria-disabled={!resolved.hasPrevious || undefined}
              onClick={() => { if (resolved.hasPrevious) onPageChange(resolved.currentPage - 1, "previous"); }}
            >
              <span aria-hidden="true"><LucideGlyph node={ChevronLeft} /></span>
            </button>
          </li>
          {openEnded ? (
            <li>
              <span className="hjm-pagination__page-label" aria-current="page">
                {openEnded.currentPageLabel}
              </span>
            </li>
          ) : null}
          {"items" in resolved && resolved.items.map((item, index) =>
            item.type === "ellipsis" ? (
              <li key={`ellipsis-${index}`}>
                <span className="hjm-pagination__ellipsis" aria-hidden="true"><LucideGlyph node={Ellipsis} /></span>
              </li>
            ) : (
              <li key={item.page}>
                <button
                  type="button"
                  className="hjm-pagination__item"
                  ref={item.current ? currentButton : undefined}
                  data-state={item.current ? "current" : "idle"}
                  aria-current={item.current ? "page" : undefined}
                  aria-label={item.accessibleName}
                  onClick={() => {
                    if (!item.current) onPageChange(item.page, "page");
                  }}
                >
                  {item.page}
                </button>
              </li>
            ),
          )}
          <li>
            <button
              type="button"
              className="hjm-pagination__item hjm-pagination__next"
              aria-label={resolved.labels.next}
              aria-disabled={!resolved.hasNext || undefined}
              onClick={() => { if (resolved.hasNext) onPageChange(resolved.currentPage + 1, "next"); }}
            >
              <span aria-hidden="true"><LucideGlyph node={ChevronRight} /></span>
            </button>
          </li>
        </ul>
      </nav>
    );
  },
);
