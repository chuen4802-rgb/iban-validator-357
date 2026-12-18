// Bulk IBAN checksum validator.
//
// One candidate per input line; one answer per line: "<CC> VALID" or
// "<CC> INVALID", where CC is the first two letters once spaces are
// stripped and the line is upper-cased, or "XX" when the line does not
// start with two ASCII letters. A candidate is valid when its cleaned
// length is 15..34, it matches /^[A-Z]{2}\d{2}[A-Z0-9]+$/, and the
// rearranged number (first four characters moved to the end, letters
// read as 10..35) is 1 mod 97.
//
// The whole input is scanned once, byte by byte. A 256-entry table
// classifies each byte: digits keep their value, letters (either case)
// store 100 + value so one comparison tells them apart, and anything
// else is negative. The four head characters are folded into a single
// number; the tail accumulates into a plain double that is only
// reduced mod 97 once it grows past 8.9e13, so the next step (at most
// acc * 100 + 35) always stays below 2^53 and exact. Because the head
// contributes the last six decimal digits of the rearranged number,
// the final check is ((tail mod 97) * 27 + head) mod 97 == 1, using
// 10^6 mod 97 = 27. As soon as a line is known invalid, the rest of it
// is skipped with Buffer.indexOf instead of being walked byte by byte.
// Answers are written into one preallocated buffer, grown only if a
// file of very short lines ever outruns the estimate. Every input
// line gets exactly one answer line, empty and spaces-only lines
// included (both answer "XX INVALID"); a trailing newline at the end
// of the file starts no extra line.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';

const TABLE = new Int16Array(256).fill(-3);
for (let d = 0; d < 10; d++) TABLE[48 + d] = d;
for (let l = 0; l < 26; l++) {
  TABLE[65 + l] = 110 + l;
  TABLE[97 + l] = 110 + l;
}

function validate(buf) {
  const n = buf.length;
  let cap = n + (n >> 1) + 64;
  let out = Buffer.allocUnsafe(cap);
  let o = 0;
  let i = 0;
  while (i < n) {
    if (o + 11 > cap) {
      const bigger = Buffer.allocUnsafe(cap * 2);
      out.copy(bigger, 0, 0, o);
      out = bigger;
      cap *= 2;
    }
    let cc0 = 88; // 'X'
    let cc1 = 88;
    let head = 0;
    let pos = 0; // cleaned characters seen so far
    let acc = 0; // tail value, reduced lazily
    let bad = 0; // 1 = invalid, skip to newline; 2 = line already ended

    // Head: two letters, then two check digits. Spaces are skipped
    // wherever they appear; a newline here ends a short line.
    while (i < n) {
      const c = buf[i++];
      if (c === 32) continue;
      if (c === 10) { bad = 2; break; }
      const v = TABLE[c];
      if (pos < 2) {
        if (v < 100) { bad = 1; break; }
        if (pos === 0) cc0 = c & ~32; else cc1 = c & ~32;
        head = head * 100 + (v - 100);
        pos++;
      } else {
        if (v < 0 || v >= 100) { bad = 1; break; }
        head = head * 10 + v;
        pos++;
        if (pos === 4) break;
      }
    }
    // Fewer than two leading letters: the country code is XX.
    if (pos < 2) { cc0 = 88; cc1 = 88; }

    // Tail: letters and digits only, cleaned length capped at 34.
    if (!bad && pos === 4) {
      while (i < n) {
        const c = buf[i++];
        if (c === 10) break;
        if (c === 32) continue;
        const v = TABLE[c];
        if (v < 0) { bad = 1; break; }
        if (++pos > 34) { bad = 1; break; }
        if (v >= 100) acc = acc * 100 + (v - 100);
        else acc = acc * 10 + v;
        if (acc > 8.9e13) acc %= 97;
      }
    }

    if (bad === 1) {
      const j = buf.indexOf(10, i);
      i = j < 0 ? n : j + 1;
    }

    const valid = !bad && pos >= 15 && ((acc % 97) * 27 + head) % 97 === 1;
    out[o++] = cc0;
    out[o++] = cc1;
    out[o++] = 32;
    if (valid) {
      out[o++] = 86; out[o++] = 65; out[o++] = 76; out[o++] = 73; out[o++] = 68; out[o++] = 10;
    } else {
      out[o++] = 73; out[o++] = 78; out[o++] = 86; out[o++] = 65;
      out[o++] = 76; out[o++] = 73; out[o++] = 68; out[o++] = 10;
    }
  }
  return out.subarray(0, o);
}

// Graded runs: every /input/<id>.in gets a /output/<id>.out. With no
// such files (trying the public sample by hand), read stdin instead.
let inputs = [];
try {
  inputs = readdirSync('/input').filter((name) => name.endsWith('.in'));
} catch {
  inputs = [];
}
if (inputs.length > 0) {
  mkdirSync('/output', { recursive: true });
  for (const name of inputs) {
    const answer = validate(readFileSync('/input/' + name));
    writeFileSync('/output/' + name.slice(0, -3) + '.out', answer);
  }
} else {
  writeFileSync(1, validate(readFileSync(0)));
}
