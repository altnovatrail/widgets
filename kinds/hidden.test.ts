import { describe, expect, it } from "vitest";
import { hiddenSection } from "./hidden.js";

describe("hiddenSection", () => {
  const things = ["box-a", "box-b", "box-c"];

  it("hides nothing where no ID names the section or a member", () => {
    const got = hiddenSection("box", things, ["1", "letters"]);
    expect(got.whole).toBe(false);
    expect([...got.members]).toEqual([]);
  });

  it("hides the members named alone", () => {
    const got = hiddenSection("box", things, ["box-b"]);
    expect(got.whole).toBe(false);
    expect([...got.members]).toEqual(["box-b"]);
  });

  it("hides the section whole by its own part", () => {
    const got = hiddenSection("box", things, ["box"]);
    expect(got.whole).toBe(true);
    expect([...got.members]).toEqual(things);
  });

  it("hides the section whole once every member is named", () => {
    const got = hiddenSection("box", things, ["box-c", "box-a", "box-b"]);
    expect(got.whole).toBe(true);
    expect([...got.members]).toEqual(things);
  });

  it("hides a section with no own part only by its members", () => {
    const options = ["option-1", "option-2"];
    expect(hiddenSection(null, options, ["option-1"]).whole).toBe(false);
    expect(hiddenSection(null, options, options).whole).toBe(true);
  });

  it("hides an empty section by its own part alone", () => {
    expect(hiddenSection("box", [], []).whole).toBe(false);
    expect(hiddenSection("box", [], ["box"]).whole).toBe(true);
    expect(hiddenSection(null, [], []).whole).toBe(false);
  });
});
