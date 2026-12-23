/**
 * Whether `next` is `from` typed on: something was added and at most one letter of `from` gave way. Compared as Hangul
 * letters, because the syllable being composed changes as it grows (한 → 하나) while the text before it stays.
 * An equal or shorter text is not a continuation: it can as well be a new message that starts the same.
 */
export function continuesText(from: string, next: string): boolean {
  const a = [...from.normalize("NFKD")], b = [...next.normalize("NFKD")];
  const shorter = Math.min(a.length, b.length);
  let start = 0, end = 0;
  while (start < shorter && a[start] === b[start]) start++;
  while (end < shorter - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++;
  const kept = start + end, removed = a.length - kept;
  return b.length > kept && removed <= 1 && kept > removed;
}
