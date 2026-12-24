// The words of the panel of bars in the text language: the parts' labels for a screen reader
// and the log of calls — a group by its label or its holder, a row of a kind, a thing with its
// parts, one behind a fence, a head over it, a thing of a row added or moved there or paired, the
// bar of the whole and each of its cells by the part it counts, a cell past its end, the gap
// between two cells, the buttons that add a thing, grow a head, deal, pack or pass a year —, the
// time the years reach, a pack of ten and a box packed, the panel's name and its keys, what it
// says after a tap that adds, grows, pairs, deals, packs or passes a year, why the rules refused
// one, and what the solver's showings say of a part. A group's label and an option's are said as
// the scene gives them. A language it lacks falls back to English.

import {
  type Group,
  type Holder,
  type PartName,
  pictureOf,
  showsCards,
  type Thing,
} from "../../kinds/bars/scene.js";
import type { Picture } from "../../kinds/line/things.js";
import { type Language, thingName } from "../line/text.js";
import type { Came } from "./layout.js";

export { type Language, language } from "../line/text.js";

/** A noun for one, for two to four and for more, as Russian counts; English has two forms. */
type Noun = readonly [one: string, few: string, many: string];

const words = {
  en: {
    panel: "Things and their parts.",
    rows: "Rows of things.",
    keys: "Arrows move along what a tap acts on; Enter or Space taps there.",
    refused: "That tap is not allowed.",
    "too-many": "No more things fit there.",
    "none-left": "Too few things are left for that.",
    most: "This button puts no more than {n}.",
    mostYears: {
      on: "This button goes no further than {n} on.",
      back: "This button goes no further than {n} back.",
    },
    "not-born": "Someone would not be born yet.",
    years: ["year", "years", "years"] satisfies Noun,
    time: { now: "now", on: "in {n}", back: "{n} ago" },
    year: { on: "a year on for everyone", back: "a year back for everyone" },
    short: {
      one: "Only 1 is left: a box holds {size}.",
      more: "Only {n} are left: a box holds {size}.",
    },
    empty: "Everything is packed.",
    "no-undo": "There is nothing to undo here.",
    "no-heads": "Every head has grown already.",
    "none-grown": "Not so many heads have grown.",
    "no-cards": "Every card has grown already.",
    "no-cards-grown": "Not so many cards have grown.",
    "none-added": "Only a thing added can be taken back.",
    "same-row": "Join a thing to one of the other row.",
    crossing: "Lines may not cross: join them in order from the left.",
    place: "Join two things in the same place.",
    "no-way": "Things can't go that way here.",
    joined: "Joined",
    parted: "Parted",
    row: "Row",
    inGroup: "things",
    grown: "grown",
    filled: "Filled",
    of: "of",
    group: "Group",
    hidden: "behind the fence",
    head: "head",
    card: "card",
    cards: "Cards",
    whole: "bar",
    cell: "cell",
    over: "over",
    between: "between",
    and: "and",
    add: "add",
    grow: "grow",
    back: "take back {n}",
    deal: "deal out, one each",
    pack: "pack a box of {n}",
    ten: "pack of ten",
    box: "box",
    packed: "Boxes packed: {n}. In them: {sum}.",
    undo: "undo",
    copies: "{n} in all",
    groups: ["group", "groups", "groups"] satisfies Noun,
    chosen: "chosen",
    counted: "counted",
    step: "step",
    answer: "answer",
    paired: "paired",
    leftOver: "left over",
    placeLeft: "empty place",
    came: { added: "added", moved: "moved" } satisfies Record<Came, string>,
    more: "{n} more",
    parts: {
      leg: ["leg", "legs", "legs"],
      wheel: ["wheel", "wheels", "wheels"],
      ear: ["ear", "ears", "ears"],
    } satisfies Record<PartName, Noun>,
    // What a cell of the bar counts: Tom knits a sock for every leg.
    cells: { leg: "sock", wheel: "wheel", ear: "ear" } satisfies Record<PartName, string>,
    holders: {
      basket: "Basket",
      box: "Box",
      fence: "Fence",
      jar: "Jar",
      pen: "Pen",
      plate: "Plate",
      pond: "Pond",
      tree: "Tree",
      yard: "Yard",
    } satisfies Record<Holder, string>,
    holderNouns: {
      basket: ["basket", "baskets", "baskets"],
      box: ["box", "boxes", "boxes"],
      fence: ["fence", "fences", "fences"],
      jar: ["jar", "jars", "jars"],
      pen: ["pen", "pens", "pens"],
      plate: ["plate", "plates", "plates"],
      pond: ["pond", "ponds", "ponds"],
      tree: ["tree", "trees", "trees"],
      yard: ["yard", "yards", "yards"],
    } satisfies Record<Holder, Noun>,
  },
  ru: {
    panel: "Вещи и их части.",
    rows: "Ряды вещей.",
    keys: "Стрелки ведут по тому, чего можно коснуться; Enter или пробел касается.",
    refused: "Так коснуться нельзя.",
    "too-many": "Больше сюда не поместится.",
    "none-left": "Осталось слишком мало вещей.",
    most: "Эта кнопка добавляет не больше {n}.",
    mostYears: {
      on: "Вперёд можно только на {n}.",
      back: "Назад можно только на {n}.",
    },
    "not-born": "Тогда кто-то ещё не родился.",
    years: ["год", "года", "лет"] satisfies Noun,
    time: { now: "сейчас", on: "через {n}", back: "{n} назад" },
    year: { on: "год вперёд для всех", back: "год назад для всех" },
    short: {
      one: "Осталось 1, а в коробке — {size}.",
      more: "Осталось {n}, а в коробке — {size}.",
    },
    empty: "Всё уже уложено.",
    "no-undo": "Здесь отменять нечего.",
    "no-heads": "Все головы уже выросли.",
    "none-grown": "Столько голов не выросло.",
    "no-cards": "Все карточки уже выросли.",
    "no-cards-grown": "Столько карточек не выросло.",
    "none-added": "Убрать можно только добавленную вещь.",
    "same-row": "Соедините вещь с вещью другого ряда.",
    crossing: "Линии не должны пересекаться: соединяйте по порядку слева.",
    place: "Соедините вещи на одном месте.",
    "no-way": "Туда отсюда перекладывать нельзя.",
    joined: "Соединены",
    parted: "Разъединены",
    row: "Ряд",
    inGroup: "вещей",
    grown: "выросло",
    filled: "Заполнено",
    of: "из",
    group: "Группа",
    hidden: "за забором",
    head: "голова",
    card: "карточка",
    cards: "Карточки",
    whole: "полоса",
    cell: "клетка",
    over: "лишняя",
    between: "между",
    and: "и",
    add: "добавить",
    grow: "дорастить",
    back: "забрать {n}",
    deal: "раздать по одной",
    pack: "уложить в коробку по {n}",
    ten: "десяток",
    box: "коробка",
    packed: "Уложено коробок: {n}. В них: {sum}.",
    undo: "отменить",
    copies: "всего {n}",
    groups: ["группа", "группы", "групп"] satisfies Noun,
    chosen: "выбран",
    counted: "счёт",
    step: "шаг",
    answer: "ответ",
    paired: "в паре",
    leftOver: "без пары",
    placeLeft: "пустое место",
    came: { added: "из добавленных", moved: "из перенесённых" } satisfies Record<Came, string>,
    more: "ещё {n}",
    parts: {
      leg: ["нога", "ноги", "ног"],
      wheel: ["колесо", "колеса", "колёс"],
      ear: ["ухо", "уха", "ушей"],
    } satisfies Record<PartName, Noun>,
    cells: { leg: "носок", wheel: "колесо", ear: "ухо" } satisfies Record<PartName, string>,
    holders: {
      basket: "Корзина",
      box: "Коробка",
      fence: "Забор",
      jar: "Банка",
      pen: "Загон",
      plate: "Тарелка",
      pond: "Пруд",
      tree: "Дерево",
      yard: "Двор",
    } satisfies Record<Holder, string>,
    holderNouns: {
      basket: ["корзина", "корзины", "корзин"],
      box: ["коробка", "коробки", "коробок"],
      fence: ["забор", "забора", "заборов"],
      jar: ["банка", "банки", "банок"],
      pen: ["загон", "загона", "загонов"],
      plate: ["тарелка", "тарелки", "тарелок"],
      pond: ["пруд", "пруда", "прудов"],
      tree: ["дерево", "дерева", "деревьев"],
      yard: ["двор", "двора", "дворов"],
    } satisfies Record<Holder, Noun>,
  },
} as const;

/** The panel's words that are no part's label, in a language. */
export const said = (lang: Language) => words[lang];

/** A count of parts with its noun: "4 legs", "1 ear", "2 колеса". */
export const partsSaid = (count: number, part: PartName, lang: Language): string =>
  counted(count, words[lang].parts[part], lang);

/** A count with its noun, in the form the language counts by: "1 год", "4 года", "11 лет". */
function counted(count: number, noun: Noun, lang: Language): string {
  const [one, few, many] = noun;
  if (lang === "en") return `${count} ${count === 1 ? one : many}`;
  const [ten, last] = [Math.floor((count % 100) / 10), count % 10];
  if (ten === 1 || last === 0 || last > 4) return `${count} ${many}`;
  return `${count} ${last === 1 ? one : few}`;
}

/** The time so many years from now: "now", "in 4 years", "2 years ago"; "через 4 года". */
export function timeSaid(years: number, lang: Language): string {
  const { time, years: noun } = words[lang];
  if (years === 0) return time.now;
  const form = years > 0 ? time.on : time.back;
  return form.replace("{n}", counted(Math.abs(years), noun, lang));
}

/** A thing's name, as the line's set names its picture. */
export const pictureName = (picture: Picture, lang: Language): string =>
  thingName({ picture }, lang);

/** A card of a number of parts, in place of a head's face: "card 5". */
export const cardName = (parts: number | null, lang: Language): string =>
  `${words[lang].card} ${parts}`;

/**
 * What a group is called: its label where the scene gives one, else "Cards" where its heads are
 * cards, else its holder, else its ID.
 */
export function groupName(
  group: Pick<Group, "id" | "label" | "holder" | "heads">,
  lang: Language,
): string {
  if (group.label !== null) return group.label;
  if (showsCards(group)) return words[lang].cards;
  if (group.holder !== null) return words[lang].holders[group.holder];
  return `${words[lang].group} ${group.id}`;
}

/** How many a group stands for, by its holder's noun: "5 boxes"; «5 коробок»; "5 groups" with none. */
export const copiesSaid = (count: number, holder: Holder | null, lang: Language): string =>
  counted(count, holder === null ? words[lang].groups : words[lang].holderNouns[holder], lang);

/** A group as its part is labelled: its name, and how many it stands for, "Plate, 5 plates in all". */
export const groupLabel = (
  group: Parameters<typeof groupName>[0] & { readonly copies: number },
  lang: Language,
): string =>
  group.copies > 1
    ? `${groupName(group, lang)}, ${words[lang].copies.replace("{n}", copiesSaid(group.copies, group.holder, lang))}`
    : groupName(group, lang);

/**
 * A thing as it stands: "dog, 4 legs"; "head, 2 legs" over a fence, its kind told by its parts
 * alone, and "head, 4 legs, take back 2" where a tap takes back what it has grown by; "card 5" of
 * a card, "card 5, take back 2" alike; "behind the fence" where a fence hides it, so its kind is not told; "cupcake, added" or
 * "duck, moved" in a row, where it came past what the scene gives its group; "rabbit, paired" where
 * a line joins it to a thing of the other row.
 */
export function thingLabel(
  thing: {
    readonly picture: Picture | null;
    readonly parts: number | null;
    readonly part: PartName | null;
  },
  as: { readonly hidden: boolean; readonly head: boolean; readonly ten?: boolean },
  lang: Language,
  came: Came | null = null,
  paired = false,
  back: number | null = null,
): string {
  if (as.hidden) return words[lang].hidden;
  const taken = back === null ? "" : `, ${words[lang].back.replace("{n}", String(back))}`;
  if (thing.picture === null) return `${cardName(thing.parts, lang)}${taken}`;
  const name = as.head ? words[lang].head : pictureName(thing.picture, lang);
  if (as.ten === true) return `${name}, ${words[lang].ten}`;
  if (paired) return `${name}, ${words[lang].paired}`;
  if (came !== null) return `${name}, ${words[lang].came[came]}`;
  if (thing.parts === null || thing.part === null) return name;
  return `${name}, ${partsSaid(thing.parts, thing.part, lang)}${taken}`;
}

/** The bar of the whole: "bar, 14". */
export const wholeLabel = (whole: number, lang: Language): string =>
  `${words[lang].whole}, ${whole}`;

/**
 * A cell of the bar by its number, by the part every thing of the scene counts — "sock 3", as Tom
 * knits a sock for every leg —, or "cell 3" where the things count parts of two names.
 */
export const cellLabel = (n: number, part: PartName | null, lang: Language): string =>
  `${part === null ? words[lang].cell : words[lang].cells[part]} ${n}`;

/** A cell past the bar's end. */
export const overLabel = (lang: Language): string => words[lang].over;

/** The gap between two neighbouring cells: "between 4 and 5". */
export const gapLabel = (from: number, lang: Language): string =>
  `${words[lang].between} ${from} ${words[lang].and} ${from + 1}`;

/** The button that puts a thing into a group: "add: duck". */
export const addLabel = (picture: Picture, lang: Language): string =>
  `${words[lang].add}: ${pictureName(picture, lang)}`;

/** The button that grows a head: "grow: +2 legs", or "grow: +2" of a card, whose parts have no name. */
export const growLabel = (more: number, part: PartName | null, lang: Language): string =>
  `${words[lang].grow}: +${part === null ? more : partsSaid(more, part, lang)}`;

/** The button that deals a round out: "deal out, one each: pear". */
export const dealLabel = (picture: Picture, lang: Language): string =>
  `${words[lang].deal}: ${pictureName(picture, lang)}`;

/** The button that packs a box: "pack a box of 6: egg". */
export const packLabel = (size: number, picture: Picture, lang: Language): string =>
  `${words[lang].pack.replace("{n}", String(size))}: ${pictureName(picture, lang)}`;

/**
 * The arrow beside pack's button: what the shell undoes, a box the learner packed, or what the
 * tutor's last reply did to them.
 */
export const undoLabel = (lang: Language): string => words[lang].undo;

/** A box packed, by its number, with what it holds: "box 2, egg, 6". */
export const boxLabel = (n: number, picture: Picture, count: number, lang: Language): string =>
  `${words[lang].box} ${n}, ${pictureName(picture, lang)}, ${count}`;

/** The button that passes a year, or goes one back: "a year on for everyone". */
export const yearLabel = (count: number, lang: Language): string =>
  count > 0 ? words[lang].year.on : words[lang].year.back;

/** Why the rules refused a year past the most its button goes to, below 0 back: "… 10 years on." */
export function mostYearsSaid(most: number, lang: Language): string {
  const { mostYears, years } = words[lang];
  const form = most > 0 ? mostYears.on : mostYears.back;
  return form.replace("{n}", counted(Math.abs(most), years, lang));
}

/** What a tap that packs says: the boxes now and what they hold, "Boxes packed: 3. In them: 18.". */
export const packedSaid = (boxes: number, sum: number, lang: Language): string =>
  words[lang].packed.replace("{n}", String(boxes)).replace("{sum}", String(sum));

/**
 * Why no more box is packed while things are left: "Only 4 are left: a box holds 6.", in Russian
 * with no word that agrees with the thing.
 */
export const shortSaid = (left: number, size: number, lang: Language): string =>
  words[lang].short[left === 1 ? "one" : "more"]
    .replace("{n}", String(left))
    .replace("{size}", String(size));

/** Why the rules refused a tap on a button that has put the most its scene lets it: "… than 5." */
export const mostSaid = (most: number, lang: Language): string =>
  words[lang].most.replace("{n}", String(most));

/**
 * Why the rules refused a tap, by their short code: past the things a group or the panel holds,
 * fewer things left than the move takes, every head or card grown, more taken back than have grown, a thing the scene gave taken back, two
 * things of one row paired, a pair's line across another's or of two places, a row no way leads to,
 * a year before someone is born, a box more once everything is packed, an undo where
 * nothing was played since the panel was laid.
 */
export function refusal(reason: string, lang: Language): string {
  const codes = [
    "too-many",
    "none-left",
    "no-heads",
    "none-grown",
    "no-cards",
    "no-cards-grown",
    "none-added",
    "same-row",
    "crossing",
    "place",
    "no-way",
    "not-born",
    "empty",
    "no-undo",
  ] as const;
  for (const code of codes) {
    if (reason === code) return words[lang][code];
  }
  return words[lang].refused;
}

/** A row of a kind, in rows by kind: "Row: duck". */
export const rowLabel = (picture: Picture, lang: Language): string =>
  `${words[lang].row}: ${pictureName(picture, lang)}`;

/**
 * What a tap that pairs says: the two things it joined, or parted, each by its name and its place
 * in its row — "Joined: cupcake 1 and rabbit 1.".
 */
export function pairSaid(
  a: {
    readonly thing: Pick<Thing, "picture">;
    readonly standing: { readonly part: string };
  },
  b: {
    readonly thing: Pick<Thing, "picture">;
    readonly standing: { readonly part: string };
  },
  joined: boolean,
  lang: Language,
): string {
  const named = (t: typeof a) =>
    `${pictureName(pictureOf(t.thing), lang)} ${t.standing.part.slice(t.standing.part.lastIndexOf("-") + 1)}`;
  const w = words[lang];
  return `${joined ? w.joined : w.parted}: ${named(a)} ${w.and} ${named(b)}.`;
}

/**
 * What a group holds after a tap that adds or grows, and how far the bar is filled where it fills:
 * "Fence, things: 5. Filled: 14 of 14." or "Fence, grown: 2. Filled: 16 of 16.".
 */
export function heldSaid(
  group: string,
  held: { readonly grown: boolean; readonly count: number },
  bar: { readonly filled: number; readonly whole: number } | null,
  lang: Language,
): string {
  const w = words[lang];
  const said = `${group}, ${held.grown ? w.grown : w.inGroup}: ${held.count}.`;
  if (bar === null) return said;
  return `${said} ${w.filled}: ${bar.filled} ${w.of} ${bar.whole}.`;
}

/** What a thing the solver's count in steps reaches says: "counted 6". */
export const countedLook = (count: number, lang: Language): string =>
  `${words[lang].counted} ${count}`;

/** What a cell of the bar the solver's count in steps is written under says: "step 4". */
export const stepLook = (count: number, lang: Language): string => `${words[lang].step} ${count}`;

/**
 * What a part the solver's answer lies on says: "answer"; a group the answer's things are laid
 * faded in, "answer, 5 more".
 */
export const answerLook = (more: number, lang: Language): string =>
  more === 0
    ? words[lang].answer
    : `${words[lang].answer}, ${words[lang].more.replace("{n}", String(more))}`;

/** What a thing the solver pairs says: "paired"; one left over with no pair, "left over". */
export const pairLook = (over: boolean, lang: Language): string =>
  over ? words[lang].leftOver : words[lang].paired;
