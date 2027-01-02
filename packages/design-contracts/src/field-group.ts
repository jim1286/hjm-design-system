import { control, spacing } from "./foundations.js";

export type FieldGroupLayout = "stack" | "inline";
/** Date and duration parts share grouping, spacing and wrapping rather than rebuilding a fieldset. */
export const fieldGroupRecipe = {
  defaults: { layout: "stack" },
  gap: "md",
  headingGap: "sm",
  supportGap: "xs",
  /** The group name outranks its members' semibold body labels; a plain legend read weaker than "시/분/초" (2026-10-17 review). */
  heading: { textVariant: "bodyLarge", emphasis: "medium" },
  inline: {
    /** @deprecated Renderers read `minWidth` (scaled by text size) so Web and Native wrap at the same width. */
    minCharacters: 10,
    // Two 44pt steppers and a two-digit value: 120 (and Web's 10ch, about 96px) left a DurationField NumberField no
    // room to draw its value at 402pt (2026-10-17 review).
    minWidth: control.minTouchTarget * 2 + spacing.xxxl,
    /** Plain text parts (year/month/day) have no stepper buttons, so all three fit one phone row. */
    textMinWidth: control.minTouchTarget * 2,
    /** Parts stop growing here so short values do not float in ~400px fields on desktop (2026-10-17 review). */
    maxWidth: (control.minTouchTarget * 2 + spacing.xxxl) * 1.5,
    /**
     * Parts of one value (hours/minutes/seconds, year/month/day) share a row only when all of them fit;
     * otherwise every part stacks. Partial wrapping left seconds alone on a second row at 402pt.
     */
    wrap: "all-or-none",
  },
} as const;

/** Related-input grouping contract. Values and submit/validation timing remain product-owned. */
export type FieldGroupMember = Readonly<{
  id: string;
  label: string;
  description?: string;
  error?: string;
  disabled?: boolean;
}>;

export type FieldGroupDescriptor = Readonly<{
  label: string;
  description?: string;
  disabled?: boolean;
  /** An empty fieldIds list is a group-only error, not a reason to mark every field invalid. */
  error?: Readonly<{ message: string; fieldIds: readonly string[] }>;
  fields: readonly FieldGroupMember[];
}>;

export type ResolvedFieldGroupMember = Readonly<{
  id: string;
  label: string;
  groupLabel: string;
  disabled: boolean;
  invalid: boolean;
  /** Renderers associate these messages without replacing a field's own help or error. */
  support: readonly Readonly<{ scope: "group" | "field"; kind: "description" | "error"; text: string }>[];
}>;

function requireText(value: unknown, name: string): asserts value is string {
  if (typeof value !== "string" || !value.trim()) throw new TypeError(`Field group ${name} must be nonempty text`);
}

/** Late native events and retained callbacks must use the current committed group policy. */
export function createFieldGroupEditSession(fields: readonly ResolvedFieldGroupMember[]) {
  let enabled = new Set(fields.filter(field => !field.disabled).map(field => field.id));
  const members = new Map(fields.map(field => [field.id, {}]));
  return {
    update(next: readonly ResolvedFieldGroupMember[]) {
      const current = new Set(next.map(field => field.id));
      // A reused id is a new mounted field after removal. Checking only enabled ids
      // would revive queued events from the old field and overwrite the new draft.
      for (const id of members.keys()) if (!current.has(id)) members.delete(id);
      for (const id of current) if (!members.has(id)) members.set(id, {});
      enabled = new Set(next.filter(field => !field.disabled).map(field => field.id));
    },
    /** Effect cleanup blocks events without treating Strict Mode replay as field removal. */
    suspend() { enabled.clear(); },
    guard<Args extends unknown[]>(id: string, callback: (...args: Args) => void): (...args: Args) => void {
      // A new host binds during render, before its committed policy enables it.
      if (!members.has(id)) members.set(id, {});
      const member = members.get(id);
      return (...args) => { if (members.get(id) === member && enabled.has(id)) callback(...args); };
    },
  };
}

function optionalText(value: unknown, name: string): void {
  if (value !== undefined) requireText(value, name);
}

function optionalBoolean(value: unknown): void {
  if (value !== undefined && typeof value !== "boolean") throw new TypeError("Field group disabled must be boolean");
}

export function resolveFieldGroup(descriptor: FieldGroupDescriptor): Readonly<{
  label: string;
  description: string | undefined;
  error: string | undefined;
  disabled: boolean;
  fields: readonly ResolvedFieldGroupMember[];
}> {
  requireText(descriptor.label, "label");
  optionalText(descriptor.description, "description");
  optionalBoolean(descriptor.disabled);
  if (!Array.isArray(descriptor.fields)) throw new TypeError("Field group fields must be an array");
  const ids = new Set<string>();
  for (const field of descriptor.fields) {
    requireText(field.id, "field id");
    requireText(field.label, "field label");
    optionalText(field.description, "field description");
    optionalText(field.error, "field error");
    optionalBoolean(field.disabled);
    if (ids.has(field.id)) throw new TypeError("Field group field ids must be unique");
    ids.add(field.id);
  }
  if (descriptor.error !== undefined) {
    requireText(descriptor.error.message, "error");
    const affected = descriptor.error.fieldIds;
    // A typo or removed field must not silently lose its validation feedback.
    // Products update the visible error with their dynamic field list atomically.
    if (!Array.isArray(affected) || new Set(affected).size !== affected.length || affected.some(id => !ids.has(id))) {
      throw new TypeError("Field group error must reference distinct current field ids");
    }
  }
  const disabled = descriptor.disabled ?? false;
  return Object.freeze({
    label: descriptor.label,
    description: descriptor.description,
    error: descriptor.error?.message,
    disabled,
    fields: Object.freeze(descriptor.fields.map(field => {
      const groupError = descriptor.error?.fieldIds.includes(field.id) ? descriptor.error.message : undefined;
      const support: ResolvedFieldGroupMember["support"][number][] = [];
      if (descriptor.description !== undefined) support.push({ scope: "group", kind: "description", text: descriptor.description });
      if (field.description !== undefined) support.push({ scope: "field", kind: "description", text: field.description });
      if (field.error !== undefined) support.push({ scope: "field", kind: "error", text: field.error });
      if (groupError !== undefined) support.push({ scope: "group", kind: "error", text: groupError });
      return Object.freeze({ id: field.id, label: field.label, groupLabel: descriptor.label,
        // Group unlock restores independently disabled members; it never enables them.
        disabled: disabled || (field.disabled ?? false), invalid: field.error !== undefined || groupError !== undefined,
        support: Object.freeze(support.map(message => Object.freeze(message))) });
    })),
  });
}
