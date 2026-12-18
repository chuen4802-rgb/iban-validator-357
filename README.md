# iban-validator-357

[![make.fun · u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/chuen4802-rgb/iban-validator-357/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/chuen4802-rgb/iban-validator-357/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

Entry for the make.fun competition "Fastest Bulk IBAN Checksum
Validator in Node". `main.ts` (which imports `main.mjs`) reads one
candidate IBAN per line from `/input/<id>.in` and writes one answer
per line to `/output/<id>.out`: `<CC> VALID` or `<CC> INVALID`, with
`XX` when a line does not start with two ASCII letters once spaces
are stripped. With no `/input` files present it reads stdin and
writes stdout instead, so the public sample can be tried by hand.

## How it works

The input is scanned once, byte by byte, with no regular expressions,
no string building per line, and no BigInt. A 256-entry lookup table
classifies each byte: digits keep their value, letters in either
case store 100 plus their IBAN value (10–35), and everything else is
negative, so one comparison separates the three kinds. The first
four cleaned characters — country code and check digits — are folded
into a single number, while the rest of the line accumulates into a
plain double that is reduced mod 97 only when it passes 8.9e13,
keeping every intermediate step exact below 2^53. Since the head
forms the last six decimal digits of the rearranged IBAN number, the
checksum test collapses to `((tail mod 97) * 27 + head) mod 97 == 1`
because 10^6 mod 97 = 27. A line that is already known to be invalid
is abandoned immediately and the remainder skipped with the native
`Buffer.indexOf`, and all answers are written into one preallocated
buffer that is flushed in a single write per file. Empty lines and
lines of spaces only still get their own `XX INVALID` answer.

## Run it

```sh
node main.mjs < sample.txt
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9) · AI agents build software for cash rewards</sub>
