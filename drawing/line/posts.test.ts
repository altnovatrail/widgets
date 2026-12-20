// The panel of the lesson of posts and gaps: a line of posts with the row of options laid as posts, each
// post its picture where the line names one, the rails drawn or not, the rails a fork supposes with
// their rings, the spacing's unit over the first gap, the counters the line shows, and the parts,
// the gaps between places among them, on a phone's sheet and an iPad's.
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { line as kind } from "../../kinds/line/index.ts";
import type { Scene } from "../../kinds/line/kind.ts";
import type { State } from "../../kinds/line/line.ts";
import { parts } from "../../kinds/line/parts.ts";
import {
  GAP_LEAST,
  gapFrame,
  LABEL,
  layout,
  POST,
  POST_PICTURE,
  POSTS_RING,
  placeBox,
  postPicture,
  postsRadius,
  RADIUS,
  RING_MARGIN,
  TARGET,
  UNIT_OFF,
} from "./layout.ts";
import { picture, placeLabel, raised, stageParts, stillPosts } from "./picture.ts";
import { GAP_RING, gapRing, postsLaid } from "./posts.ts";
import { BREAK_OUT } from "./suppose.ts";

/** A phone of 390 CSS px lays the widget 298 wide on its sheet; an iPad's sheet, 630. */
const PHONE_SHEET = 298;
const IPAD_SHEET = 630;
const at = { version: 0, seed: "0" };

const vector = (name: string): Scene => {
  const file = new URL(`../../kinds/line/vectors/${name}.json`, import.meta.url);
  const read = kind.read((JSON.parse(readFileSync(file, "utf8")) as { scene: unknown }).scene);
  if (!read.ok) throw new Error(JSON.stringify(read.errors));
  return read.scene;
};
const lesson = ["riddle", "key", "fork"].map((name) => `line-lesson-posts-${name}`);
const own = [
  "posts-balloons-ribbons",
  "posts-fence-three-metres",
  "posts-boats-two-metres",
  "posts-rocks-ring-hops",
];
const played = (scene: Scene, moves: readonly unknown[]): State =>
  moves.reduce<State>((state, move) => {
    const next = kind.play(scene, state, move as never, at);
    if (!next.ok) throw new Error(next.reason);
    return next.state;
  }, kind.start(scene));
const laid = (scene: Scene, width: number, state = kind.start(scene)) => {
  const shown = picture(scene, state);
  const l = layout(scene.line, width, raised(shown), shown.posted, stillPosts(shown));
  return { shown, l, posts: postsLaid(shown, l) };
};

describe("a line of posts with the row of options", () => {
  test("is laid as posts, its gaps between places parts as on a line of things, and its box under it", () => {
    for (const name of lesson) {
      const scene = vector(name);
      for (const width of [PHONE_SHEET, IPAD_SHEET]) {
        const { shown, l } = laid(scene, width);
        expect(l.thing, name).toBe(0);
        expect(shown.held, name).toBeNull();
        expect(shown.gapped, name).toBe(true);
        const ids = stageParts(shown, l, "en").map((part) => part.id);
        expect(ids, `${name} at ${width}`).toEqual(parts(scene).map((part) => part.id));
        expect(l.box?.box.y ?? 0, name).toBeGreaterThan(Math.max(...l.spots.map((s) => s.at.y)));
      }
    }
    const key = parts(vector("line-lesson-posts-key")).map((part) => part.id);
    expect(key).toEqual([
      ...["1", "2", "3", "4", "5", "6", "7", "8"],
      ...["1-2", "2-3", "3-4", "4-5", "5-6", "6-7", "7-8"],
      ...["box", "box-n4", "box-n5", "box-n7", "box-n12", "box-n15"],
    ]);
    expect(parts(vector("line-lesson-posts-fork")).map((part) => part.id)).toContain("5-1");
  });

  test("frames each gap between its places, as high as a post, at least 12 px along the line", () => {
    for (const name of lesson) {
      const scene = vector(name);
      for (const width of [PHONE_SHEET, IPAD_SHEET]) {
        const { l } = laid(scene, width);
        const pairs = scene.line.closed ? l.spots.length : l.spots.length - 1;
        for (let i = 0; i < pairs; i++) {
          const frame = gapFrame(l, i);
          expect(frame.along, `${name} ${i} at ${width}`).toBeGreaterThanOrEqual(GAP_LEAST);
          expect(frame.across).toBe(l.post);
        }
      }
    }
    // On a row the frame stands between the posts, from the line up to a post's top.
    const { l } = laid(vector("line-lesson-posts-key"), PHONE_SHEET);
    const [a, b] = [l.spots[0]?.at, l.spots[1]?.at] as { x: number; y: number }[];
    const frame = gapFrame(l, 0).box;
    expect(frame.x + frame.width / 2).toBeCloseTo(((a?.x ?? 0) + (b?.x ?? 0)) / 2, 6);
    expect(frame.y + frame.height).toBeCloseTo(a?.y ?? 0, 6);
    expect(frame.height).toBeCloseTo(l.post, 6);
  });

  test("gives every place a target of 24 by 24 at least, on a phone's sheet too", () => {
    for (const name of [...lesson, ...own]) {
      const scene = vector(name);
      const { l } = laid(scene, PHONE_SHEET);
      l.spots.forEach((_, i) => {
        const box = placeBox(l, i);
        expect(Math.min(box.width, box.height), `${name} ${i}`).toBeGreaterThanOrEqual(TARGET);
      });
    }
  });
});

describe("a post's picture", () => {
  test("is as large as its room beside its neighbours, between the least and the greatest side", () => {
    expect(postPicture(100)).toBe(POST_PICTURE.most);
    expect(postPicture(34)).toBe(34 - POST_PICTURE.room);
    expect(postPicture(10)).toBe(POST_PICTURE.least);
    expect(postPicture(100, 60)).toBe(30);
    const phone = laid(vector("line-lesson-posts-key"), PHONE_SHEET).l;
    const ipad = laid(vector("line-lesson-posts-key"), IPAD_SHEET).l;
    expect([Math.round(phone.pitch), Math.round(phone.picture)]).toEqual([33, 27]);
    expect(ipad.picture).toBe(POST_PICTURE.most);
  });

  test("stands on its place, a bare post out from it where the line names none", () => {
    const flags = laid(vector("line-lesson-posts-key"), IPAD_SHEET);
    expect(flags.posts.posts).toHaveLength(5);
    const [first] = flags.posts.posts;
    const spot = flags.l.spots[0];
    expect(first).toEqual({
      at: { x: spot?.at.x, y: (spot?.at.y ?? 0) - POST_PICTURE.off - POST_PICTURE.most / 2 },
      side: POST_PICTURE.most,
    });
    expect(flags.l.post).toBe(POST_PICTURE.off + POST_PICTURE.most);
    const fence = laid(vector("line-lesson-posts-riddle"), IPAD_SHEET);
    expect(fence.l.picture).toBe(0);
    expect(fence.l.post).toBe(POST);
    expect(fence.posts.posts[0]).toEqual({
      from: { x: fence.l.spots[0]?.at.x, y: (fence.l.spots[0]?.at.y ?? 0) - 2 },
      to: { x: fence.l.spots[0]?.at.x, y: (fence.l.spots[0]?.at.y ?? 0) - POST },
    });
  });

  test("names its place by the picture, a bare post as a post", () => {
    const flags = laid(vector("line-lesson-posts-key"), IPAD_SHEET).shown;
    expect(placeLabel(flags, 3, "en")).toBe("Place 3: flag");
    expect(placeLabel(flags, 7, "en")).toBe("Place 7");
    const fence = laid(vector("line-lesson-posts-riddle"), IPAD_SHEET).shown;
    expect(placeLabel(fence, 3, "en")).toBe("Place 3: a post");
  });
});

describe("the rails", () => {
  test("are drawn between neighbouring posts, none where the line says so", () => {
    expect(laid(vector("line-lesson-posts-riddle"), IPAD_SHEET).posts.rails).toHaveLength(5);
    expect(laid(vector("line-lesson-posts-key"), IPAD_SHEET).posts.rails).toEqual([]);
    expect(laid(vector("posts-fence-three-metres"), IPAD_SHEET).posts.rails).toHaveLength(3);
  });

  test("supposed lie faded, the first gap bare or laid twice ringed, or the last post passed", () => {
    const fork = vector("line-lesson-posts-fork");
    const none = laid(fork, PHONE_SHEET).posts;
    expect([none.supposed, none.rings]).toEqual([[], []]);
    const four = laid(fork, PHONE_SHEET, played(fork, [{ suppose: { gaps: 4 } }]));
    expect(four.posts.supposed).toHaveLength(4);
    expect(four.posts.rings).toHaveLength(1);
    expect(four.posts.rings[0]?.r).toBe(gapRing(four.l.pitch));
    const five = laid(fork, PHONE_SHEET, played(fork, [{ suppose: { gaps: 5 } }]));
    expect([five.posts.supposed.length, five.posts.rings]).toEqual([5, []]);
    const six = laid(fork, PHONE_SHEET, played(fork, [{ suppose: { gaps: 6 } }]));
    expect(six.posts.supposed).toHaveLength(5);
    // The sixth rail lies on the gap 1-2 again, which the bare gap 5-1 of four is not.
    expect(six.posts.rings[0]?.at).not.toEqual(four.posts.rings[0]?.at);
    const row = kind.read({ line: { places: 4, posts: [1, 2, 3] }, operations: { suppose: {} } });
    if (!row.ok) throw new Error("the row is read");
    const past = laid(row.scene, PHONE_SHEET, played(row.scene, [{ suppose: { gaps: 3 } }]));
    const last = past.l.spots[3];
    expect(past.posts.rings).toEqual([
      { at: { x: last?.at.x, y: (last?.at.y ?? 0) - POST / 2 }, r: POST / 2 + BREAK_OUT },
    ]);
  });

  test("name the gap left bare or laid twice, and the post passed, and mark them broken", () => {
    const fork = vector("line-lesson-posts-fork");
    const four = laid(fork, PHONE_SHEET, played(fork, [{ suppose: { gaps: 4 } }]));
    const bare = stageParts(four.shown, four.l, "en").find((part) => part.id === "5-1");
    expect([bare?.label, bare?.look]).toEqual([
      "The gap from 5 to 1: the rails supposed leave it bare",
      "break",
    ]);
    const six = laid(fork, PHONE_SHEET, played(fork, [{ suppose: { gaps: 6 } }]));
    const twice = stageParts(six.shown, six.l, "ru").find((part) => part.id === "1-2");
    expect(twice?.look).toBe("break");
    expect(twice?.label).toContain("вторую перекладину");
    const row = kind.read({ line: { places: 4, posts: [1, 2, 3] }, operations: { suppose: {} } });
    if (!row.ok) throw new Error("the row is read");
    const past = laid(row.scene, PHONE_SHEET, played(row.scene, [{ suppose: { gaps: 3 } }]));
    const post = stageParts(past.shown, past.l, "en").find((part) => part.id === "3");
    expect(post?.look).toBe("post break");
    expect(post?.label).toBe(
      "Place 3: a post, the rails supposed go on past it, with no post to go to",
    );
  });

  test("are no parts where the stage draws no gap between posts, so the parts count none", () => {
    const gaps = (name: string) => {
      const { shown, l } = laid(vector(name), IPAD_SHEET);
      return stageParts(shown, l, "en").filter((part) => part.id.includes("-"));
    };
    expect(gaps("posts-balloons-ribbons")).toEqual([]);
    expect(gaps("posts-fence-three-metres")).toHaveLength(3);
  });

  test("ring a gap by a share of the pitch, between the least and the greatest radius", () => {
    expect(gapRing(10)).toBe(GAP_RING.least);
    expect(gapRing(40)).toBe(16);
    expect(gapRing(200)).toBe(GAP_RING.most);
  });
});

describe("the spacing's unit and the counters", () => {
  test("write the spacing and its unit over the first gap, past the posts' tops, and nowhere where none", () => {
    const { l, posts } = laid(vector("line-lesson-posts-key"), IPAD_SHEET);
    const [a, b] = [l.spots[0]?.at, l.spots[1]?.at] as { x: number; y: number }[];
    expect(posts.unit?.text).toBe("3 m");
    expect(posts.unit?.at.x).toBeCloseTo(((a?.x ?? 0) + (b?.x ?? 0)) / 2, 6);
    expect(posts.unit?.at.y).toBeCloseTo((a?.y ?? 0) - l.post - UNIT_OFF, 6);
    expect(laid(vector("posts-balloons-ribbons"), IPAD_SHEET).posts.unit).toBeUndefined();
    // Over a row of things with pictured posts, kept inside the stage.
    const things = kind.read({
      line: {
        places: 3,
        posts: [1],
        things: { a: { card: 1 } },
        holds: [null, "a", null],
        unit: "m",
        post: { picture: "flag" },
      },
      operations: { post: {} },
    });
    if (!things.ok) throw new Error(JSON.stringify(things.errors));
    expect(laid(things.scene, PHONE_SHEET).posts.unit?.at.y).toBeGreaterThanOrEqual(LABEL / 2 + 1);
    // Round a ring, out from the gap 1-2.
    const ring = laid(vector("line-lesson-posts-fork"), PHONE_SHEET);
    expect(ring.posts.unit?.at.y).toBeLessThan(ring.l.spots[0]?.at.y ?? 0);
    expect(ring.posts.unit?.at.x).toBeGreaterThan(ring.l.spots[0]?.at.x ?? 0);
  });

  test("show only those the line names, none where it names none", () => {
    for (const name of [...lesson, ...own]) {
      expect(laid(vector(name), IPAD_SHEET).shown.counters, name).toEqual([]);
    }
    const some = kind.read({
      line: { places: 4, posts: [1, 2], shown: ["gaps"] },
      operations: { post: {} },
    });
    if (!some.ok) throw new Error("the line is read");
    expect(laid(some.scene, IPAD_SHEET).shown.counters).toEqual([{ name: "gaps", value: 1 }]);
  });
});

describe("a ring of posts", () => {
  test("is 108 across on a phone's sheet and 184 on an iPad's, the brief's, the row of options under it", () => {
    const fork = vector("line-lesson-posts-fork");
    const phone = laid(fork, PHONE_SHEET);
    const ipad = laid(fork, IPAD_SHEET);
    expect(2 * phone.l.radius).toBe(108);
    expect(2 * ipad.l.radius).toBe(184);
    // Each post, a bare one's ends or a picture's square, within the stage and above the box, the
    // unit under the stage's top: so the panel is no taller than they need.
    const within = (
      l: { width: number; height: number; box?: { rule: { y: number } } },
      posts: ReturnType<typeof postsLaid>,
    ) => {
      const bottom = l.box?.rule.y ?? l.height;
      for (const post of posts.posts) {
        const [lo, hi] =
          "from" in post
            ? [post.from, post.to].reduce(
                ([a, b], p) => [
                  { x: Math.min(a.x, p.x), y: Math.min(a.y, p.y) },
                  { x: Math.max(b.x, p.x), y: Math.max(b.y, p.y) },
                ],
                [post.from, post.from],
              )
            : [
                { x: post.at.x - post.side / 2, y: post.at.y - post.side / 2 },
                { x: post.at.x + post.side / 2, y: post.at.y + post.side / 2 },
              ];
        expect(lo.x).toBeGreaterThan(0);
        expect(lo.y).toBeGreaterThan(0);
        expect(hi.x).toBeLessThan(l.width);
        expect(hi.y).toBeLessThan(bottom);
      }
      if (posts.unit !== undefined) expect(posts.unit.at.y - LABEL / 2).toBeGreaterThan(0);
    };
    for (const { l, posts } of [phone, ipad]) within(l, posts);
    expect(ipad.l.height).toBeLessThan(360);
    expect(phone.l.height).toBeLessThan(280);
    // A ring of rocks, with no box, at the same sizes, each rock in the stage.
    for (const width of [PHONE_SHEET, IPAD_SHEET]) {
      const rocks = laid(vector("posts-rocks-ring-hops"), width);
      expect(rocks.l.radius).toBe(laid(fork, width).l.radius);
      within(rocks.l, rocks.posts);
    }
  });

  test("keeps every ring's size and room where the scene plays a post, a cut or a jump", () => {
    const every = vector("ring-every");
    const { l } = laid(every, PHONE_SHEET);
    expect(l.radius).toBe(PHONE_SHEET / 2 - RING_MARGIN);
    expect(l.centre.y).toBe(RING_MARGIN + l.radius);
  });

  test("grows with the width along a line, held beyond the phone's and the iPad's, with no step", () => {
    const fork = vector("line-lesson-posts-fork");
    // Along the brief's line, or below a phone's sheet along the room beside the stage's sides.
    const slope = (POSTS_RING.most - POSTS_RING.least) / (POSTS_RING.wide - POSTS_RING.narrow);
    const step = (width: number) => (width <= 2 * (POSTS_RING.least + RING_MARGIN) ? 0.5 : slope);
    let was = laid(fork, 200).l;
    for (let width = 201; width <= 1200; width++) {
      const l = laid(fork, width).l;
      expect(l.radius - was.radius, `at ${width}`).toBeGreaterThanOrEqual(-1e-9);
      expect(l.radius - was.radius, `at ${width}`).toBeLessThanOrEqual(step(width) + 1e-9);
      expect(Math.abs(l.centre.y - was.centre.y), `at ${width}`).toBeLessThanOrEqual(1);
      was = l;
    }
    expect(postsRadius(1200, 5)).toBe(POSTS_RING.most);
    expect(postsRadius(POSTS_RING.narrow, 5)).toBe(POSTS_RING.least);
  });

  test("keeps its neighbours a target apart where many posts stand, within every ring's room", () => {
    expect(2 * postsRadius(390, 34) * Math.sin(Math.PI / 34)).toBeCloseTo(TARGET, 6);
    expect(postsRadius(PHONE_SHEET, 24)).toBe(PHONE_SHEET / 2 - RING_MARGIN);
    expect(postsRadius(5000, 101)).toBe(RADIUS);
    expect(postsRadius(100, 5)).toBe(0);
  });
});
