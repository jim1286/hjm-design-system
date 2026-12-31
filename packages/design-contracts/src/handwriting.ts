// Handwriting (Native beta, 2026-12-31): words somebody wrote, a diary line or a letter, in Nanum Pen Script.
export type HandwritingSize = "body" | "title";

export const handwritingRecipe = {
  /** One face, one weight: a bolder one would be faked by the phone. */
  face: "NanumPenScript",
  /** The face draws small for its size. These stand as tall as `body` and `title` of the interface font beside them. */
  sizes: { body: { fontSize: 20, lineHeight: 28 }, title: { fontSize: 26, lineHeight: 34 } } satisfies Readonly<Record<HandwritingSize, Readonly<{ fontSize: number; lineHeight: number }>>>,
  defaults: { size: "body" as HandwritingSize },
} as const;
