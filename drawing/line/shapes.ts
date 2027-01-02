// The figures a thing of line is drawn with — circles, ellipses, rectangles, paths and a line of
// text — in a square of 100 by 100, each naming the class of the look that paints it, and the
// attributes of the SVG element each becomes. Nothing here names the DOM: the drawing lays them.

/** The side of the square a thing is drawn in; the drawing scales it to the thing's size. */
export const VIEW = 100;

/** A figure of a thing: an SVG element by its name, the class of the look, and where it lies. */
export type Drawn =
  | {
      readonly el: "circle";
      readonly look: string;
      readonly cx: number;
      readonly cy: number;
      readonly r: number;
    }
  | {
      readonly el: "ellipse";
      readonly look: string;
      readonly cx: number;
      readonly cy: number;
      readonly rx: number;
      readonly ry: number;
    }
  | {
      readonly el: "rect";
      readonly look: string;
      readonly x: number;
      readonly y: number;
      readonly width: number;
      readonly height: number;
      readonly rx: number;
    }
  | { readonly el: "path"; readonly look: string; readonly d: string }
  | {
      readonly el: "text";
      readonly look: string;
      readonly x: number;
      readonly y: number;
      readonly size: number;
      readonly text: string;
    };

// A tenth of a unit is finer than a pixel at every size a thing is drawn, and keeps the paths short.
const round = (value: number): number => Math.round(value * 10) / 10;

export const circle = (look: string, cx: number, cy: number, r: number): Drawn => ({
  el: "circle",
  look,
  cx,
  cy,
  r,
});

export const ellipse = (look: string, cx: number, cy: number, rx: number, ry: number): Drawn => ({
  el: "ellipse",
  look,
  cx,
  cy,
  rx,
  ry,
});

export const rect = (
  look: string,
  x: number,
  y: number,
  width: number,
  height: number,
  rx = 0,
): Drawn => ({ el: "rect", look, x, y, width, height, rx });

export const path = (look: string, d: string): Drawn => ({ el: "path", look, d });

/** A straight stroke from one point to another as a filled band of a width, so it scales with the thing. */
export function bar(
  look: string,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
): Drawn {
  const length = Math.hypot(x2 - x1, y2 - y1) || 1;
  const nx = (-(y2 - y1) / length) * (width / 2);
  const ny = ((x2 - x1) / length) * (width / 2);
  const points = [
    [x1 + nx, y1 + ny],
    [x2 + nx, y2 + ny],
    [x2 - nx, y2 - ny],
    [x1 - nx, y1 - ny],
  ].map(([x, y]) => `${round(x as number)} ${round(y as number)}`);
  return path(look, `M${points.join(" L")} Z`);
}

/** A ring between two circles about one centre: the look's paths fill by the even-odd rule. */
export function ring(look: string, cx: number, cy: number, outer: number, inner: number): Drawn {
  const half = (r: number) =>
    `M${round(cx)} ${round(cy - r)} A${r} ${r} 0 1 0 ${round(cx)} ${round(cy + r)} A${r} ${r} 0 1 0 ${round(cx)} ${round(cy - r)} Z`;
  return path(look, `${half(outer)} ${half(inner)}`);
}

/** A star of five points about a centre, its first point up. */
export function star(look: string, cx: number, cy: number, outer: number, inner: number): Drawn {
  const points: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    points.push(`${round(cx + r * Math.cos(a))} ${round(cy + r * Math.sin(a))}`);
  }
  return path(look, `M${points.join(" L")} Z`);
}

/** A line of text, centred on its point, at a size in the square's units. */
export const words = (look: string, x: number, y: number, size: number, text: string): Drawn => ({
  el: "text",
  look,
  x,
  y,
  size,
  text,
});

/**
 * The attributes of the SVG element a figure becomes, the class among them; a text's are those
 * that centre it on its point, and its words are the element's content.
 */
export function attributes(drawn: Drawn): Record<string, string> {
  const own: Record<string, string> = { class: drawn.look };
  switch (drawn.el) {
    case "circle":
      return { ...own, cx: `${drawn.cx}`, cy: `${drawn.cy}`, r: `${drawn.r}` };
    case "ellipse":
      return { ...own, cx: `${drawn.cx}`, cy: `${drawn.cy}`, rx: `${drawn.rx}`, ry: `${drawn.ry}` };
    case "rect":
      return {
        ...own,
        x: `${drawn.x}`,
        y: `${drawn.y}`,
        width: `${drawn.width}`,
        height: `${drawn.height}`,
        rx: `${drawn.rx}`,
      };
    case "path":
      return { ...own, d: drawn.d };
    case "text":
      return {
        ...own,
        x: `${drawn.x}`,
        y: `${drawn.y}`,
        "font-size": `${drawn.size}`,
        "text-anchor": "middle",
        "dominant-baseline": "central",
      };
  }
}

/**
 * The box a figure takes in the square: a path's by the points its commands name, a circle's arc
 * by points along it; a text's by its size, a figure's width each.
 */
export function bounds(drawn: Drawn): {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
} {
  switch (drawn.el) {
    case "circle":
      return {
        x0: drawn.cx - drawn.r,
        y0: drawn.cy - drawn.r,
        x1: drawn.cx + drawn.r,
        y1: drawn.cy + drawn.r,
      };
    case "ellipse":
      return {
        x0: drawn.cx - drawn.rx,
        y0: drawn.cy - drawn.ry,
        x1: drawn.cx + drawn.rx,
        y1: drawn.cy + drawn.ry,
      };
    case "rect":
      return { x0: drawn.x, y0: drawn.y, x1: drawn.x + drawn.width, y1: drawn.y + drawn.height };
    case "text": {
      const half = (drawn.size * 0.6 * drawn.text.length) / 2;
      return {
        x0: drawn.x - half,
        y0: drawn.y - drawn.size / 2,
        x1: drawn.x + half,
        y1: drawn.y + drawn.size / 2,
      };
    }
    case "path":
      return pathBounds(drawn.d);
  }
}

// Points along a circle's arc from one point to another, its radius and flags as SVG has them; a
// radius too short for the chord grows to half of it, as SVG grows it.
function arcPoints(
  from: readonly [number, number],
  r: number,
  large: boolean,
  sweep: boolean,
  to: readonly [number, number],
): [number, number][] {
  const hx = (from[0] - to[0]) / 2;
  const hy = (from[1] - to[1]) / 2;
  const h2 = hx * hx + hy * hy;
  if (h2 === 0) return [];
  const radius = Math.max(r, Math.sqrt(h2));
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, (radius * radius - h2) / h2));
  const cx = (from[0] + to[0]) / 2 + k * hy;
  const cy = (from[1] + to[1]) / 2 - k * hx;
  const a0 = Math.atan2(from[1] - cy, from[0] - cx);
  let turn = Math.atan2(to[1] - cy, to[0] - cx) - a0;
  if (sweep && turn < 0) turn += 2 * Math.PI;
  if (!sweep && turn > 0) turn -= 2 * Math.PI;
  return Array.from({ length: 33 }, (_, i): [number, number] => {
    const a = a0 + (turn * i) / 32;
    return [cx + radius * Math.cos(a), cy + radius * Math.sin(a)];
  });
}

// Every command of a thing's path is absolute: M, L, H, V, Q, C, A and Z.
function pathBounds(d: string) {
  const points: [number, number][] = [];
  for (const [, command, args] of d.matchAll(/([MLHVQCAZ])([^MLHVQCAZ]*)/g)) {
    const n = (args as string)
      .trim()
      .split(/[\s,]+/)
      .filter((s) => s !== "")
      .map(Number);
    if (command === "H" || command === "V") {
      const [x, y] = points.at(-1) ?? [0, 0];
      for (const to of n) points.push(command === "H" ? [to, y] : [x, to]);
      continue;
    }
    if (command === "A") {
      for (let i = 0; i + 6 < n.length; i += 7) {
        const from = points.at(-1) ?? [0, 0];
        const to: [number, number] = [n[i + 5] as number, n[i + 6] as number];
        points.push(...arcPoints(from, n[i] as number, n[i + 3] === 1, n[i + 4] === 1, to), to);
      }
      continue;
    }
    for (let i = 0; i + 1 < n.length; i += 2) points.push([n[i] as number, n[i + 1] as number]);
  }
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}
