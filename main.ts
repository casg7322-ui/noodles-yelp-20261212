// Your Instant Noodles' One-Line Yelp Review of Your Life Choices — make.fun entry.
//
// The line, and why this mechanism was chosen:
//
//   "he cut me strand by strand with kitchen scissors so his slurping
//    wouldn't wake his roommate ... then drank my broth in one loud gulp."
//
// The field is saturated with the brief's own example details — in the
// harvested entries, roughly two thirds use a third/fourth packet this
// week, about half a deadline due at nine, and a third the unwashed mug.
// This line uses none of that stack. Its scene is a single physical ritual
// with a consequence: the owner is considerate enough to silence the
// noodles strand by strand for his roommate's 6am shift, then undoes the
// whole courtesy with one loud gulp of broth. The payoff is caused by the
// setup, not bolted on, and the closing verdict ("I was silenced for
// nothing") is the noodle's own grievance — first person from inside the
// packet, rating first, complaint and turn inside one breath.
//
// Saturation check behind this choice: across 1,223 harvested entry texts,
// "scissors" and "gulp" never appear, "strand by strand" never appears,
// and the only roommate-waking neighbours are a kettle whistle and a baby
// — the motive is familiar, the mechanism is not in the field.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LINE =
  "★★☆☆☆ At 2:12am he cut me strand by strand with kitchen scissors so his slurping wouldn't wake his roommate before her 6am shift, then drank my broth in one loud gulp. I was silenced for nothing.";

// The gate: /output/entry.txt must be UTF-8 text of 1..199 characters and
// not only whitespace. I count code points (the stars are one code point
// each but three bytes), and I budget for the trailing newline so the file
// on disk stays inside the gate either way the scorer counts.
const GATE_MAX = 199;

function codePoints(text: string): string[] {
  return [...text];
}

function fail(check: string, detail: string): never {
  throw new Error(`entry validation failed [${check}]: ${detail}`);
}

function validateGate(text: string): void {
  const chars = codePoints(text);

  if (chars.length === 0) fail("non-empty", "line has 0 characters");
  if (chars.length > GATE_MAX)
    fail("length", `line has ${chars.length} code points, gate allows ${GATE_MAX}`);
  // The file gets one trailing newline; keep the whole file inside the gate.
  if (chars.length + 1 > GATE_MAX)
    fail("length-with-newline", `line + newline would be ${chars.length + 1} code points`);

  if (text.trim().length === 0) fail("visible-text", "line is only whitespace");
  if (text !== text.trim())
    fail("no-padding", "line has leading or trailing whitespace padding");
  // A stray URL or handle would read as promo to the judge and break the
  // noodle's-eye voice, so reject them outright rather than trusting the
  // text to stay clean.
  if (/https?:\/\/|www\.|@\w/.test(text))
    fail("no-links", "line contains a link or handle");

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const cp = ch.codePointAt(0) ?? 0;
    if (ch === "\n" || ch === "\r")
      fail("single-line", `line break at index ${i} — the entry must be one line`);
    if (cp < 0x20 || (cp >= 0x7f && cp <= 0x9f))
      fail("no-control-chars", `control character U+${cp.toString(16)} at index ${i}`);
    // Zero-width and bidi-control characters would be invisible padding.
    if ((cp >= 0x200b && cp <= 0x200f) || (cp >= 0x202a && cp <= 0x202e) || cp === 0xfeff)
      fail("no-invisible-chars", `invisible character U+${cp.toString(16)} at index ${i}`);
    if (ch === " " && chars[i + 1] === " ")
      fail("single-spaces", `double space starting at index ${i}`);
    if (ch === "\t") fail("no-tabs", `tab at index ${i} — spaces only`);
  }
}

// Topical hardening: these checks pin the exact comic structure the line
// depends on, so an accidental edit cannot quietly break the joke while
// still passing the gate. Order matters — rating, hour, silencing, motive,
// undoing gulp, verdict.
function validateStructure(text: string): void {
  const anchors: Array<[string, string]> = [
    ["rating", "★★☆☆☆"],
    ["anchor-hour", "2:12am"],
    ["anchor-scissors", "cut me strand by strand with kitchen scissors"],
    ["anchor-motive", "wouldn't wake his roommate before her 6am shift"],
    ["anchor-gulp", "drank my broth in one loud gulp"],
    ["anchor-verdict", "I was silenced for nothing."],
  ];

  let cursor = -1;
  for (const [name, needle] of anchors) {
    const at = text.indexOf(needle);
    if (at === -1) fail(name, `missing anchor ${JSON.stringify(needle)}`);
    if (at <= cursor)
      fail(name, `anchor ${JSON.stringify(needle)} at index ${at} is out of order (previous anchor ended near ${cursor})`);
    cursor = at;
  }

  // The rating must open the line: the judge brief wants a star rating
  // worked into the voice, and the stars are the fastest Yelp signal.
  if (!text.startsWith("★★☆☆☆ "))
    fail("rating-first", "line must open with the star rating followed by a space");

  // The verdict closes the line and nothing follows it — the noodle's
  // grievance is the last thing the judge reads.
  if (!text.endsWith("I was silenced for nothing."))
    fail("verdict-last", "line must end with the silenced-for-nothing verdict");

  // Setup and payoff must share the first sentence: the scissors courtesy
  // and the gulp that undoes it are one cause-and-effect beat, so the joke
  // lands before the verdict rather than being saved for a final clause.
  const firstSentenceEnd = text.indexOf(". ");
  const firstSentence = text.slice(0, firstSentenceEnd);
  if (!firstSentence.includes("kitchen scissors") || !firstSentence.includes("loud gulp"))
    fail("payoff-early", "the scissors setup and the gulp payoff must land in the first sentence");
}

function main(): void {
  validateGate(LINE);
  validateStructure(LINE);

  const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(outputDir, "entry.txt"), LINE + "\n", "utf8");
}

main();
