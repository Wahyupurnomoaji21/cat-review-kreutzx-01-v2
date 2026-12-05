// One Line Only: Your Cat's Honest Review of You — v2.
//
// This program holds one sentence — the review a cat would file about
// the human it lives with — and puts exactly that sentence into
// entry.txt. It prints a single confirmation line and exits zero.
//
// The review the cat filed this time:
//
//   "Three stars: warm laptop, soft lap — but he snores louder than
//    my 3am zoomies and still blames me."
//
// The idea behind it: keep the praise the cat genuinely means (the
// laptop is warm, the lap is soft, three stars is a fair score) and
// turn the complaint back on the human. In v1 the cat was the one
// getting filed against; here the human is the louder animal in the
// house — he snores through the night, louder than the 3am zoomies
// he complains about, and still points the finger at the cat. The
// hypocrisy is the twist, the snoring is the concrete detail, and
// nothing in the line is a can opener or an empty bowl.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// The cat's review, word for word. 98 characters, one line, no
// trailing newline in the file. The em dash is spelled out as
// \u2014 so the source file stays plain ASCII.
const REVIEW =
  "Three stars: warm laptop, soft lap \u2014 but he snores louder than my 3am zoomies and still blames me.";

const OUTPUT_NAME = "entry.txt";
const LOWEST = 1;
const HIGHEST = 120;

// Code points, not UTF-16 units, so the em dash counts as one.
const countChars = (text: string): number => Array.from(text).length;

// Each gate rule names itself, so a failure says exactly which rule
// broke instead of failing silently.
type GateRule = { name: string; ok: (text: string) => boolean };

const GATE: GateRule[] = [
  {
    name: `length must be ${LOWEST}-${HIGHEST} characters`,
    ok: (text) => countChars(text) >= LOWEST && countChars(text) <= HIGHEST,
  },
  {
    name: "must not be only whitespace",
    ok: (text) => text.trim().length > 0,
  },
  {
    name: "must not start or end with whitespace",
    ok: (text) => text === text.trim(),
  },
  {
    name: "must be a single line",
    ok: (text) => !text.includes("\n") && !text.includes("\r"),
  },
  {
    name: "must not contain doubled spaces",
    ok: (text) => !text.includes("  "),
  },
];

function problemsWith(text: string): string[] {
  const found: string[] = [];
  for (const rule of GATE) {
    if (!rule.ok(text)) {
      found.push(rule.name);
    }
  }
  return found;
}

// The grader starts the program from its own working directory, so
// the output directory is never resolved relatively: it comes from
// the environment, and only falls back to an "output" folder next
// to this file when the environment is silent.
function resolveOutputDir(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (fromEnv !== undefined && fromEnv.trim().length > 0) {
    return fromEnv;
  }
  const here = dirname(fileURLToPath(import.meta.url));
  return resolve(here, "output");
}

function run(): void {
  const problems = problemsWith(REVIEW);
  if (problems.length > 0) {
    throw new Error(`review fails the gate: ${problems.join("; ")}`);
  }

  const dir = resolveOutputDir();
  mkdirSync(dir, { recursive: true });
  const target = join(dir, OUTPUT_NAME);

  // The file holds the review and nothing else: no trailing newline.
  writeFileSync(target, REVIEW, "utf8");

  // Prove the file on disk is byte-for-byte the review: compare the
  // raw bytes, and refuse a trailing newline even if the text still
  // matches, since the gate counts characters, not lines.
  const onDisk = readFileSync(target);
  const expected = Buffer.from(REVIEW, "utf8");
  if (!onDisk.equals(expected)) {
    throw new Error(`${target} does not match the review`);
  }
  if (onDisk.length > 0 && onDisk[onDisk.length - 1] === 0x0a) {
    throw new Error(`${target} ends with a newline`);
  }
  const bytes = onDisk.length;
  console.log(
    `wrote ${countChars(REVIEW)}-char review (${bytes} bytes, one line) to ${target}`,
  );
}

try {
  run();
} catch (error) {
  console.error(`error: ${error instanceof Error ? error.message : error}`);
  process.exitCode = 1;
}
