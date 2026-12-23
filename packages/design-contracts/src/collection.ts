import type {
  AsyncCollectionState,
  ComboboxCommitReason,
  ComboboxFiltering,
  ComboboxInput,
  CollectionItemDescriptor,
  CollectionKey,
  CollectionSectionDescriptor,
  SelectItemDescriptor,
  SelectSelection,
  WebKeyboardKey,
} from "./behaviors.js";

export type CollectionSource<
  Key extends CollectionKey = CollectionKey,
  SectionKey extends CollectionKey = CollectionKey,
> =
  | Readonly<{ items: readonly CollectionItemDescriptor<Key>[]; sections?: never }>
  | Readonly<{
      items?: never;
      sections: readonly CollectionSectionDescriptor<Key, SectionKey>[];
    }>;

export type SelectCollectionSectionDescriptor<
  Key extends CollectionKey = CollectionKey,
  SectionKey extends CollectionKey = CollectionKey,
> = Readonly<{
  id: SectionKey;
  items: readonly SelectItemDescriptor<Key>[];
}> &
  (
    | Readonly<{ label: string; accessibilityLabel?: string }>
    | Readonly<{ label?: string; accessibilityLabel: string }>
  );

/** Select/Combobox source excludes Menu-only danger tone and shortcut. */
export type SelectCollectionSource<
  Key extends CollectionKey = CollectionKey,
  SectionKey extends CollectionKey = CollectionKey,
> =
  | Readonly<{ items: readonly SelectItemDescriptor<Key>[]; sections?: never }>
  | Readonly<{
      items?: never;
      sections: readonly SelectCollectionSectionDescriptor<Key, SectionKey>[];
    }>;

export type CollectionValidationOptions = Readonly<{
  requireItemLabel?: boolean;
  requireTextValue?: boolean;
  requireSectionName?: boolean;
}>;

export const collectionValidationDefaults = {
  requireItemLabel: true,
  requireTextValue: true,
  requireSectionName: true,
} as const satisfies Required<CollectionValidationOptions>;

function assertNonEmpty(value: string, name: string): void {
  if (!value.trim()) throw new TypeError(`${name} must not be empty`);
}

/**
 * Validates renderer-neutral collection identity before focus or selection state
 * is derived. Item IDs are global across sections because selection APIs expose
 * one key namespace.
 */
export function validateCollection<
  Key extends CollectionKey,
  SectionKey extends CollectionKey,
>(
  source: CollectionSource<Key, SectionKey>,
  options: CollectionValidationOptions = collectionValidationDefaults,
): void {
  const resolved = { ...collectionValidationDefaults, ...options };
  const itemIds = new Set<Key>();
  const sectionIds = new Set<SectionKey>();
  const sections = source.sections;
  const items = sections
    ? sections.flatMap((section) => {
        assertNonEmpty(section.id, "section id");
        if (sectionIds.has(section.id)) {
          throw new TypeError(`duplicate section id: ${section.id}`);
        }
        sectionIds.add(section.id);
        if (resolved.requireSectionName) {
          const name = section.accessibilityLabel?.trim() || section.label;
          if (!name) {
            throw new TypeError(`section ${section.id} needs an accessible name`);
          }
          assertNonEmpty(name, `section ${section.id} name`);
        }
        return section.items;
      })
    : source.items;

  for (const item of items) {
    assertNonEmpty(item.id, "item id");
    if (itemIds.has(item.id)) {
      throw new TypeError(`duplicate item id: ${item.id}`);
    }
    itemIds.add(item.id);
    if (resolved.requireItemLabel) {
      assertNonEmpty(item.label, `item ${item.id} label`);
    }
    if (resolved.requireTextValue) {
      assertNonEmpty(item.textValue, `item ${item.id} textValue`);
    }
  }
}

export function flattenCollectionItems<
  Key extends CollectionKey,
  SectionKey extends CollectionKey,
>(
  source: CollectionSource<Key, SectionKey>,
): readonly CollectionItemDescriptor<Key>[] {
  return source.sections
    ? source.sections.flatMap((section) => section.items)
    : source.items;
}

export function resolveCollectionItem<
  Key extends CollectionKey,
  SectionKey extends CollectionKey,
>(
  source: CollectionSource<Key, SectionKey>,
  key: Key | null | undefined,
): CollectionItemDescriptor<Key> | null {
  if (key == null) return null;
  return flattenCollectionItems(source).find((item) => item.id === key) ?? null;
}

export type ReconcileSelectOptions<
  Key extends CollectionKey = CollectionKey,
> = Readonly<{
  disallowEmptySelection?: boolean;
  /** Retains a committed key while an async collection is transient. */
  asyncState?: AsyncCollectionState;
  /** Preserves committed copy when the current result page omits the item. */
  selectedItem?: SelectItemDescriptor<Key>;
}>;

export type CollectionNavigationIntent =
  | "next"
  | "previous"
  | "first"
  | "last";

export function getCollectionNavigationIntent(
  key: WebKeyboardKey,
): CollectionNavigationIntent | undefined {
  if (key === "ArrowDown") return "next";
  if (key === "ArrowUp") return "previous";
  if (key === "Home") return "first";
  if (key === "End") return "last";
  return undefined;
}

/** Navigation math shared by Menu, Select, Combobox and future listboxes. */
export function getCollectionNavigationTarget<
  Key extends CollectionKey,
  SectionKey extends CollectionKey,
>(
  source: CollectionSource<Key, SectionKey>,
  currentKey: Key | null | undefined,
  intent: CollectionNavigationIntent,
  loop = true,
): Key | undefined {
  validateCollection(source);
  const enabled = flattenCollectionItems(source).filter((item) => !item.disabled);
  if (enabled.length === 0) return undefined;
  if (intent === "first") return enabled[0]?.id;
  if (intent === "last") return enabled.at(-1)?.id;
  const currentIndex = enabled.findIndex((item) => item.id === currentKey);
  if (currentIndex < 0) {
    return intent === "previous" ? enabled.at(-1)?.id : enabled[0]?.id;
  }
  const nextIndex = currentIndex + (intent === "next" ? 1 : -1);
  if (!loop && (nextIndex < 0 || nextIndex >= enabled.length)) {
    return enabled[currentIndex]?.id;
  }
  return enabled[(nextIndex + enabled.length) % enabled.length]?.id;
}

export type CollectionTypeaheadOptions<
  Key extends CollectionKey = CollectionKey,
> = Readonly<{
  locale?: string | readonly string[];
  startsAfterKey?: Key | null;
}>;

function collectionTextStartsWith(
  textValue: string,
  query: string,
  locale?: string | readonly string[],
): boolean {
  const candidate = textValue.normalize("NFC").trimStart();
  const normalizedQuery = query.normalize("NFC").trim();
  if (!normalizedQuery) return false;
  const collator = new Intl.Collator(locale, {
    usage: "search",
    sensitivity: "base",
  });
  // Collation-equivalent prefixes do not always have the same UTF-16 length
  // (for example German ß and ss), so compare a small prefix window instead
  // of slicing only by query.length.
  const maxPrefixLength = Math.min(
    candidate.length,
    normalizedQuery.length + 4,
  );
  for (let length = 1; length <= maxPrefixLength; length += 1) {
    if (collator.compare(candidate.slice(0, length), normalizedQuery) === 0) {
      return true;
    }
  }
  return false;
}

/** Letters as read: a base character with its marks is one, however many code units it takes. */
const letterCount = (text: string) => text.normalize("NFC").match(/\P{M}\p{M}*/gu)?.length ?? 0;

/**
 * Products own buffering; this helper owns matching order and disabled skip. A one-letter query starts after
 * `startsAfterKey`, a longer one at it, so pass one letter when the same letter is typed again.
 */
export function getCollectionTypeaheadMatch<
  Key extends CollectionKey,
  SectionKey extends CollectionKey,
>(
  source: CollectionSource<Key, SectionKey>,
  query: string,
  options: CollectionTypeaheadOptions<Key> = {},
): Key | undefined {
  validateCollection(source);
  if (!query.trim()) return undefined;
  const enabled = flattenCollectionItems(source).filter((item) => !item.disabled);
  if (enabled.length === 0) return undefined;
  const currentIndex = enabled.findIndex(
    (item) => item.id === options.startsAfterKey,
  );
  // A longer prefix narrows the search, so the item it already stands on is asked first; one letter goes to the next match.
  const start = letterCount(query.trim()) > 1 && currentIndex >= 0 ? currentIndex : currentIndex + 1;
  for (let offset = 0; offset < enabled.length; offset += 1) {
    const item = enabled[(start + offset) % enabled.length];
    if (
      item &&
      collectionTextStartsWith(item.textValue, query, options.locale)
    ) {
      return item.id;
    }
  }
  return undefined;
}

/** Missing keys clear; disabled-but-still-present selections are retained. */
export function reconcileSelectSelection<
  Key extends CollectionKey,
  SectionKey extends CollectionKey,
>(
  source: SelectCollectionSource<Key, SectionKey>,
  selectedKey: Key | null,
  options: ReconcileSelectOptions<Key> = {},
): Key | null {
  validateCollection(source);
  if (options.selectedItem) {
    validateCollection({ items: [options.selectedItem] });
    if (selectedKey == null) {
      throw new RangeError("selectedItem requires a selectedKey");
    }
    if (options.selectedItem.id !== selectedKey) {
      throw new RangeError("selectedItem id must match selectedKey");
    }
  }
  const items = flattenCollectionItems(source);
  if (selectedKey != null && items.some((item) => item.id === selectedKey)) {
    return selectedKey;
  }
  if (
    selectedKey != null &&
    (options.asyncState?.status === "loading" ||
      options.asyncState?.status === "loadingMore" ||
      options.asyncState?.status === "error")
  ) {
    return selectedKey;
  }
  if (options.disallowEmptySelection) {
    return items.find((item) => !item.disabled)?.id ?? null;
  }
  return null;
}

/** Resolves visible Select copy independently from a transient result page. */
export function resolveSelectSelectedItem<
  Key extends CollectionKey,
  SectionKey extends CollectionKey,
>(
  source: SelectCollectionSource<Key, SectionKey>,
  selectedKey: Key | null,
  selectedItem?: SelectItemDescriptor<Key>,
): SelectItemDescriptor<Key> | null {
  validateCollection(source);
  if (selectedItem) validateCollection({ items: [selectedItem] });
  if (selectedKey == null) {
    if (selectedItem) {
      throw new RangeError("selectedItem requires a selectedKey");
    }
    return null;
  }
  if (selectedItem && selectedItem.id !== selectedKey) {
    throw new RangeError("selectedItem id must match selectedKey");
  }
  const itemInSource = source.sections
    ? source.sections
        .flatMap((section) => section.items)
        .find((item) => item.id === selectedKey)
    : source.items.find((item) => item.id === selectedKey);
  return selectedItem ?? itemInSource ?? null;
}

export type SelectOpenChangeReason =
  | "trigger"
  | "keyboard"
  | "selection"
  | "escape"
  | "outside"
  | "blur"
  | "programmatic";

export type SelectOpenState =
  | Readonly<{
      open: boolean;
      defaultOpen?: never;
      onOpenChange(open: boolean, reason: SelectOpenChangeReason): void;
    }>
  | Readonly<{
      open?: never;
      defaultOpen?: boolean;
      onOpenChange?: (open: boolean, reason: SelectOpenChangeReason) => void;
    }>;

export type SelectLabel =
  | Readonly<{ label: string; accessibilityLabel?: string }>
  | Readonly<{ label?: never; accessibilityLabel: string }>;

export type SelectConfiguration = Readonly<{
  disallowEmptySelection?: boolean;
  loop?: boolean;
}>;

export type SelectCollectionState<
  Key extends CollectionKey = CollectionKey,
> = Readonly<{
  asyncState?: AsyncCollectionState;
  selectedItem?: SelectItemDescriptor<Key>;
}>;

export type SelectState<Key extends CollectionKey = CollectionKey> =
  SelectSelection<Key> &
    SelectOpenState &
    SelectLabel &
    SelectConfiguration &
    SelectCollectionState<Key>;

export type ComboboxCollectionState =
  | Readonly<{
      filtering?: Extract<ComboboxFiltering, "local">;
      asyncState?: AsyncCollectionState;
      queryValue?: never;
      resultQuery?: never;
    }>
  | Readonly<{
      filtering: Extract<ComboboxFiltering, "external">;
      asyncState: AsyncCollectionState;
      /** Canonical query currently requested by the product search adapter. */
      queryValue: string;
      /** Exact canonical query that produced the supplied external items. */
      resultQuery: string;
    }>;

/**
 * The future adaptive Combobox keeps selection, editable input and popup state
 * independently controlled. External results carry their originating query so
 * a renderer can reject responses that arrived after the input changed.
 */
export type ComboboxState<Key extends CollectionKey = CollectionKey> =
  SelectSelection<Key> &
    ComboboxInput &
    SelectOpenState &
    SelectLabel &
    ComboboxCollectionState &
    Readonly<{ loop?: boolean }> &
    Readonly<{
      /** Preserves committed copy when transient external results omit it. */
      selectedItem?: SelectItemDescriptor<Key>;
      onCommit?: (key: Key | null, reason: ComboboxCommitReason) => void;
    }>;

export function isComboboxResultCurrent(
  queryValue: string,
  resultQuery: string,
): boolean {
  return queryValue === resultQuery;
}

/**
 * External result pages are not the source of truth for a committed value.
 * A product may supply the committed descriptor while a different query is
 */
export function resolveComboboxSelectedItem<
  Key extends CollectionKey,
  SectionKey extends CollectionKey,
>(
  source: SelectCollectionSource<Key, SectionKey>,
  selectedKey: Key | null,
  selectedItem?: SelectItemDescriptor<Key>,
): SelectItemDescriptor<Key> | null {
  validateCollection(source);
  if (selectedItem) validateCollection({ items: [selectedItem] });
  if (selectedKey == null) {
    if (selectedItem) {
      throw new RangeError("selectedItem requires a selectedKey");
    }
    return null;
  }
  if (selectedItem && selectedItem.id !== selectedKey) {
    throw new RangeError("selectedItem id must match selectedKey");
  }
  // A supplied descriptor is the committed snapshot. Prefer it even if a
  // stale external page happens to contain the same stable key.
  if (selectedItem) return selectedItem;
  const itemInResults = source.sections
    ? source.sections
        .flatMap((section) => section.items)
        .find((item) => item.id === selectedKey)
    : source.items.find((item) => item.id === selectedKey);
  if (itemInResults) return itemInResults;
  throw new RangeError(`Selected combobox item is unavailable: ${selectedKey}`);
}

/** The committed selection the input text was last matched to. */
export type ComboboxInputSync = Readonly<{
  /** `null` when nothing is selected. */
  key: string | null;
  /** `null` while the option of a selected key is still unknown, for example while its list loads. */
  label: string | null;
  /** The text still has to take `label`; it waits for the end of the current edit. */
  pending: boolean;
}>;

/**
 * Keeps uncontrolled Combobox text in step with a selection its owner changes.
 *
 * A changed key rewrites the text to its label, except when typing itself emptied the selection: that text is the
 * user's search. A changed label of the same key (a translation, or options that arrived late) rewrites only text that
 * still reads as the old label. While `editing`, a rewrite waits, because replacing the text would break the syllable
 * being composed. The same `sync` object comes back when nothing changed.
 */
export function resolveComboboxInputSync(
  sync: ComboboxInputSync,
  committed: Readonly<{ key: string | null; label: string | null }>,
  input: Readonly<{
    value: string;
    /**
     * The user has edited the text since it last followed the selection, and an edit empties the selection. Always false
     * for a renderer whose edits leave the selection alone: there an emptied key is the owner's change.
     */
    typed: boolean;
    /** The text must not be replaced now. */
    editing: boolean;
  }>,
): Readonly<{ sync: ComboboxInputSync; value: string; typed: boolean }> {
  const keyChanged = committed.key !== sync.key;
  if (!keyChanged && committed.label === sync.label && (!sync.pending || input.editing)) {
    return { sync, value: input.value, typed: input.typed };
  }
  const rewrites = keyChanged
    ? committed.key !== null || !input.typed
    : sync.pending || input.value === (sync.label ?? "");
  const pending = rewrites && input.editing;
  return {
    sync: { key: committed.key, label: committed.label, pending },
    value: rewrites && !pending ? committed.label ?? "" : input.value,
    typed: input.typed && (!rewrites || pending),
  };
}
