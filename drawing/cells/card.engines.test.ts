// The card of cells seen flat in Chromium, WebKit and Firefox, opened by the test host as the
// platform's host opens it, played by touch on the parts the widget reports: the key's card with
// its dot, ⟳ beside it and the four pictures under it, each with its letter, chosen by a tap; step 4
// of the key turned by a tap on ⟳ to the brief's state, the squares and the dot laid where they lie
// now, no picture and no height changed; the fork's mirror tapped; the brief's sizes on a phone's
// panel; the paper of a star's hole folded by a tap on its line, punched by a tap on a cell and
// opened on two stars; and the card's quarter turn run by Playwright's clock. The scene vectors
// themselves are played by the files of their shares. Every message the widget sends is held to
// the protocol by the test host. The engines are those the environment's ENGINES names, all three
// without it.
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { MIRROR_PART, TURN_PART } from "../../kinds/cells/parts.ts";
import {
  type Box,
  parts as partsOf,
  quiet,
  messages as sentBy,
  settled,
  type TestHost,
  widgetFrame,
} from "../../template/harness.ts";
import {
  bundleInEngines,
  click,
  frameWidth,
  openPaused,
  POLL,
  stateAt as stateAtOn,
  stood,
  type Tab,
} from "../play.engines.ts";
import { PANEL } from "./flat.fixture.ts";
import { CARD_MS } from "./flatCard.ts";
import { named } from "./play.engines.ts";

const slow = { timeout: 90_000 };

bundleInEngines("cells", (on) => {
  let tab: Tab;
  beforeAll(() => {
    tab = on.tab;
  });

  const { open, parts, stateAt } = on;
  const sizes = async () => (await sentBy(tab)).filter((m) => m.method === "size").length;
  const states = async () => (await sentBy(tab)).filter((m) => m.method === "state").length;
  const tapOn = async (id: string) => click(tab, (await parts()).get(id));
  const key = () => named("mirror-and-turn-key.json").scene;
  const at = async (version: number) => (await stateAt(version)) as Record<string, unknown>;

  test(
    "lays the key's card with its dot, ⟳ beside it and four pictures under it, each with its letter, which take no tap there and are chosen by a tap where they take one",
    slow,
    async () => {
      await open(key());
      const frame = await widgetFrame(tab);
      const ids = [...(await parts()).keys()];
      expect(ids).toEqual([
        ...["A1", "A2", "B1", "B2", "sign-1", TURN_PART],
        ...["a", "b", "c", "d"].map((id) => `option-${id}`),
      ]);
      // The card's four squares, and four in each of the four pictures.
      expect(await frame.locator("g.flat-card rect.flat-cell").count()).toBe(4);
      expect(await frame.locator("rect.flat-cell").count()).toBe(4 + 16);
      expect(await frame.locator("circle.flat-dot").count()).toBe(1 + 4);
      expect(await frame.locator("text.flat-piece-name").allTextContents()).toEqual([..."ABCD"]);
      // The dot takes the look's red, never the default black of a shape unstyled.
      const fill = await frame
        .locator("g.flat-card circle.flat-dot")
        .evaluate((c) => c.ownerDocument.defaultView?.getComputedStyle(c).fill ?? "");
      expect(fill).not.toBe("rgb(0, 0, 0)");
      const got = await parts();
      const [a, d] = [got.get("option-a") as Box, got.get("option-d") as Box];
      expect(a.y).toBeCloseTo(d.y);
      // The key's pictures take no tap: a tap on one chooses nothing.
      await tapOn("option-c");
      await quiet(tab);
      expect(await states()).toBe(0);
      const { options_tap: _, ...tappable } = key() as Record<string, unknown>;
      await open(tappable);
      await tapOn("option-c");
      expect((await at(1)).option).toBe("c");
      await (await widgetFrame(tab)).locator("rect.flat-chosen").waitFor();
    },
  );

  test(
    "turns the key's card a quarter by a tap on ⟳ to the brief's state, its squares and dot laid where they lie, no picture and no height changed",
    slow,
    async () => {
      await open(key());
      const before = await parts();
      const asked = await sizes();
      await tapOn(TURN_PART);
      expect(await at(1)).toEqual({
        marks: { A1: { color: "yellow" }, B1: { color: "blue" } },
        card: { turn: 1, mirrored: false },
        option: null,
      });
      await quiet(tab);
      const after = await parts();
      // The yellow square went from the top left to the top right, the dot to the bottom right.
      expect(after.get("A1")?.x).toBeCloseTo(before.get("A2")?.x ?? 0);
      expect(after.get("sign-1")?.y).toBeGreaterThan(before.get("sign-1")?.y ?? 0);
      for (const id of ["option-a", "option-d", TURN_PART]) {
        expect(after.get(id)).toEqual(before.get(id));
      }
      expect(await sizes()).toBe(asked);
    },
  );

  test("mirrors the fork's card by a tap on its mirror", slow, async () => {
    await open(named("mirror-and-turn-fork.json").scene);
    const frame = await widgetFrame(tab);
    expect(await frame.locator("rect.flat-mirror").count()).toBe(1);
    await tapOn(MIRROR_PART);
    expect((await at(1)).card).toEqual({ turn: 0, mirrored: true });
  });

  test(
    "lays the brief's sizes on a phone's panel — a card of 112, ⟳ of 40, four pictures in one line 260 wide — and turns the card there",
    slow,
    async () => {
      await open(key());
      const wide = await frameWidth(tab, `${PANEL}px`);
      try {
        await quiet(tab);
        const got = await parts();
        const [first, last] = [got.get("A1") as Box, got.get("B2") as Box];
        expect(first.width).toBeCloseTo(56);
        expect(last.x + last.width - first.x).toBeCloseTo(112);
        expect((got.get(TURN_PART) as Box).width).toBeCloseTo(40);
        const [a, d] = [got.get("option-a") as Box, got.get("option-d") as Box];
        expect(d.x + d.width - a.x).toBeCloseTo(260);
        await tapOn(TURN_PART);
        expect((await at(1)).card).toEqual({ turn: 1, mirrored: false });
      } finally {
        await frameWidth(tab, wide);
        await settled(tab);
      }
    },
  );

  test(
    "folds the paper of a star's hole by a tap on its line, punches it by a tap on a cell and opens it on two stars",
    slow,
    async () => {
      await open(named("paper-flat-star.json").scene);
      const frame = await widgetFrame(tab);
      expect(await frame.locator("path.flat-fold-line").count()).toBe(1);
      // Each picture shows its holes: one on A and B, two on C, D and E.
      expect(await frame.locator("g.flat-hole").count()).toBe(8);
      await tapOn("v2");
      expect((await at(1)).paper).toMatchObject({ folded: { A4: "A1" } });
      expect(await frame.locator("rect.flat-paper-off").count()).toBe(6);
      await tapOn("B1");
      expect((await at(2)).paper).toMatchObject({ punched: ["B1", "B4"] });
      await quiet(tab);
      expect(await frame.locator("rect.flat-paper-off").count()).toBe(0);
      expect(await frame.locator("g.flat-hole").count()).toBe(8 + 2);
      await tapOn("option-c");
      expect((await at(3)).option).toBe("c");
    },
  );

  // The card's motion run by Playwright's clock, in a browser of its own, since the clock once
  // installed stays for the page's life.
  describe("with the clock", () => {
    let clocked: TestHost;
    let page: Tab;

    beforeAll(async () => {
      clocked = await on.launch();
      page = clocked.tab;
      await page.clock.install({ time: 1_000_000 });
    }, 60_000);

    afterAll(async () => {
      await clocked?.browser.close();
    });

    const turned = async () =>
      (await widgetFrame(page)).locator("g.flat-card").getAttribute("transform");

    test(
      "turns the card a quarter in a piece's time, its parts reported where it lands",
      slow,
      async () => {
        await openPaused(page, named("mirror-and-turn-key.json").scene);
        expect(await turned()).toBeNull();
        await click(page, (await partsOf(page)).get(TURN_PART));
        await stateAtOn(page, 1, "the turn", POLL);
        const landing = (await partsOf(page)).get("A1");
        await page.clock.runFor(CARD_MS / 2);
        expect(await turned()).toMatch(/^rotate\(-\d/);
        await page.clock.runFor(CARD_MS);
        await stood(page);
        expect(await turned()).toBeNull();
        expect((await partsOf(page)).get("A1")).toEqual(landing);
      },
    );
  });
});
