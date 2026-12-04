// What every kind's drawing reads alike of a key the learner presses.

/**
 * The Latin letter a key stands for, in lower case: the one it types where that is a letter of A
 * to Z, and where it types a letter of another script, as Cyrillic, the one its place has on a US
 * keyboard, `KeyboardEvent.code`; undefined otherwise. A layout of Latin letters keeps its own
 * keys, so no other key there, its punctuation or a letter such as Turkish ı, reads as a letter by
 * its place, and neither does a key the browser names, as a dead key or an input method's.
 */
export function keyLetter(key: string, code: string): string | undefined {
  if (/^[a-z]$/i.test(key)) return key.toLowerCase();
  if (!/^\p{L}$/u.test(key) || /^\p{Script=Latin}$/u.test(key)) return undefined;
  return /^Key([A-Z])$/.exec(code)?.[1]?.toLowerCase();
}
