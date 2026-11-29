import { MD } from "@spindle/Support/MD";
import { expect, test } from "vitest";

test("formats headings at the selected level", () => {
  expect(MD.heading(" Title ")).toBe("## Title");
  expect(MD.heading("Title", 1)).toBe("# Title");
});

test("formats bullets and bullet lists with the requested indentation", () => {
  expect(MD.bullet("  * item  ")).toBe("  - item");
  expect(MD.bullet("+ item")).toBe("  - item");
  expect(MD.bullet("item", 2)).toBe("    - item");
  expect(MD.bulletList(["- first", "  second  ", "third"], 1)).toBe(
    "  - first\n    second\n    third",
  );
  expect(MD.bulletList([])).toBe("");
});

test("joins text lists with the selected separator", () => {
  expect(MD.listToText(["foo", "bar", "baz"])).toBe("foo\nbar\nbaz");
  expect(MD.listToText(["foo", "bar"], ", ")).toBe("foo, bar");
  expect(MD.listToText([])).toBe("");
});

test("cleans comment markers from string arrays and multiline strings", () => {
  expect(MD.cleanCommentLines(["# foo", "// bar", "- baz", "; qux"])).toBe("foo\nbar\nbaz\nqux");
  expect(MD.cleanCommentLines("# foo\n// bar")).toBe("foo\nbar");
});
