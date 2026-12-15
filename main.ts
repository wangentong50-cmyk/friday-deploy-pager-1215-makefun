// One Line, Real Pain: Deploying on a Friday
// Gate: /output/entry.txt is UTF-8 text of 1..140 characters, not only
// white space, and the judge wants a single funny line about deploying
// code on a Friday. This program validates its own line against that
// gate (plus stricter house rules) before writing it out, so a bad
// edit fails loudly here instead of scoring Valid = 0 on the board.

import { mkdirSync, writeFileSync, chmodSync } from "node:fs";
import { dirname } from "node:path";

const MAX_CHARS = 140;
const MIN_CHARS = 40;

// The entry. The joke: a Friday deploy framed as a kind weekend plan
// for the bug, which then brings the pager along and moves in.
const ENTRY =
  "I deployed on Friday to give the bug a weekend with family; it brought my pager as its plus-one and moved into production.";

// Words that must appear, in this order, for the line to stay on the
// subject the judge is briefed on: a Friday deploy, a bug, the pager
// that ruins the weekend, and production where it all lands.
const REQUIRED_IN_ORDER = ["deployed", "Friday", "bug", "pager", "production"];

// Stock deployment-joke phrasing the originality criterion punishes.
const BANNED_CLICHES = [
  "never deploy on friday",
  "deploy on friday they said",
  "it works on my machine",
  "works on my machine",
  "happy friday",
  "yolo",
  "ship it",
  "rollback friday",
  "see you monday",
];

interface GateResult {
  ok: boolean;
  problems: string[];
  charCount: number;
  wordCount: number;
}

function countCodePoints(text: string): number {
  // The gate counts characters; count code points, not UTF-16 units,
  // so an astral character could never sneak past the cap.
  let n = 0;
  for (const _ch of text) n += 1;
  return n;
}

function checkSingleLine(text: string, problems: string[]): void {
  if (/[\r\n\u2028\u2029]/.test(text)) {
    problems.push("entry must be a single line (found a line break)");
  }
  if (text !== text.trim()) {
    problems.push("entry must not start or end with white space");
  }
  if (/ {2,}/.test(text)) {
    problems.push("entry must not contain double spaces");
  }
  if (/\t/.test(text)) {
    problems.push("entry must not contain tab characters");
  }
}

function checkLength(text: string, problems: string[]): number {
  const chars = countCodePoints(text);
  if (chars < 1) problems.push("entry is empty; gate needs 1..140 characters");
  if (chars > MAX_CHARS) {
    problems.push(`entry is ${chars} characters; gate cap is ${MAX_CHARS}`);
  }
  if (chars > 0 && chars < MIN_CHARS) {
    problems.push(`entry is only ${chars} characters; too thin to land a joke`);
  }
  if (!/\S/.test(text)) problems.push("entry is only white space");
  return chars;
}

function checkRequiredOrder(text: string, problems: string[]): void {
  const lower = text.toLowerCase();
  let cursor = -1;
  for (const word of REQUIRED_IN_ORDER) {
    const at = lower.indexOf(word.toLowerCase(), cursor + 1);
    if (at === -1) {
      problems.push(
        cursor === -1
          ? `missing required word "${word}"`
          : `required word "${word}" missing or out of order`,
      );
      return;
    }
    cursor = at;
  }
}

function checkCliches(text: string, problems: string[]): void {
  const lower = text.toLowerCase();
  for (const cliche of BANNED_CLICHES) {
    if (lower.includes(cliche)) {
      problems.push(`entry uses stock phrasing "${cliche}"`);
    }
  }
}

function checkShape(text: string, problems: string[]): number {
  const words = text.split(/\s+/).filter((w) => w.length > 0);
  if (words.length < 10) problems.push("entry needs at least ten words");
  if (words.length > 30) problems.push("entry is wordy for a one-liner");
  if (!/[.!?]$/.test(text)) {
    problems.push("entry should end with sentence punctuation");
  }
  const semicolons = (text.match(/;/g) ?? []).length;
  if (semicolons > 1) problems.push("at most one semicolon in a one-liner");
  // No shouting: an all-caps word longer than three letters reads as
  // padding to a comedy judge.
  for (const word of words) {
    const letters = word.replace(/[^A-Za-z]/g, "");
    if (letters.length > 3 && letters === letters.toUpperCase()) {
      problems.push(`word "${word}" is shouted in all caps`);
    }
  }
  return words.length;
}

function checkPunchlinePlacement(text: string, problems: string[]): void {
  // The recognisable pain (the pager) must land in the back half of
  // the line, after the setup, or the joke reads front-loaded.
  const pagerAt = text.toLowerCase().indexOf("pager");
  if (pagerAt !== -1 && pagerAt < text.length / 2) {
    problems.push("punchline word \"pager\" arrives before the setup ends");
  }
  const weekendAt = text.toLowerCase().indexOf("weekend");
  if (weekendAt === -1) {
    problems.push("entry should name the weekend the deploy ruins");
  } else if (pagerAt !== -1 && weekendAt > pagerAt) {
    problems.push("weekend setup should come before the pager punchline");
  }
}

function runGate(text: string): GateResult {
  const problems: string[] = [];
  checkSingleLine(text, problems);
  const charCount = checkLength(text, problems);
  checkRequiredOrder(text, problems);
  checkCliches(text, problems);
  checkPunchlinePlacement(text, problems);
  const wordCount = checkShape(text, problems);
  return { ok: problems.length === 0, problems, charCount, wordCount };
}

function writeEntry(text: string): string {
  const out = process.env.ENTRY_OUT ?? "/output/entry.txt";
  mkdirSync(dirname(out), { recursive: true, mode: 0o755 });
  writeFileSync(out, text + "\n", { encoding: "utf8", mode: 0o644 });
  chmodSync(out, 0o644);
  return out;
}

function main(): void {
  const gate = runGate(ENTRY);
  if (!gate.ok) {
    for (const problem of gate.problems) {
      console.error(`gate: ${problem}`);
    }
    process.exit(1);
  }
  const out = writeEntry(ENTRY);
  console.log(
    `wrote ${out}: ${gate.charCount}/${MAX_CHARS} chars, ${gate.wordCount} words`,
  );
  console.log(ENTRY);
}

main();
