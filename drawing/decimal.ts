// A decimal as a picture writes it, by the language: a whole number of tenths, of hundredths or of
// finer parts, with a point in English and a comma in Russian. The data of a scene hold the whole
// number alone, so every sum of them is exact and no text of theirs waits for a translation.
import type { Language } from "./line/text.js";

/**
 * The number of so many parts, `places` digits of it after the point, no zero left at the end: 340
 * of hundredths is "3.4", and 300 is "3". Below zero it opens with the minus sign.
 */
export function decimalText(count: number, places: number, lang: Language): string {
  const digits = String(Math.abs(count)).padStart(places + 1, "0");
  const point = digits.length - places;
  let end = digits.length;
  while (end > point && digits[end - 1] === "0") end--;
  const rest = end === point ? "" : `${lang === "ru" ? "," : "."}${digits.slice(point, end)}`;
  return `${count < 0 ? "−" : ""}${digits.slice(0, point)}${rest}`;
}
