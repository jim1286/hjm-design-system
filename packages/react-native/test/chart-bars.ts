/** Bars are drawn as paths so that a stack rounds only its outer end (chartBarPath); tests still reason about their boxes. */
export const isBarPath = (props: Readonly<Record<string, unknown>>) => typeof props.d === "string" && /^M[^L]*Z$/u.test(props.d) && props.fill !== "none";

export function barBox(d: string) {
  const xs: number[] = [], ys: number[] = [];
  for (const [, command, body] of d.matchAll(/([MHVA])([^MHVAZ]*)/gu)) {
    const numbers = body!.trim().split(/[ ,]+/u).map(Number);
    if (command === "H") xs.push(numbers[0]!);
    else if (command === "V") ys.push(numbers[0]!);
    else { xs.push(numbers.at(-2)!); ys.push(numbers.at(-1)!); }
  }
  const x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

/** Rounded corners of one bar path. */
export const barCorners = (d: string) => d.match(/A/gu)?.length ?? 0;
