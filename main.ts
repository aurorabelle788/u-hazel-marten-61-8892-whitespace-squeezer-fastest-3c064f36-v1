const { readdirSync, readFileSync, writeFileSync } = require('node:fs');

// Whitespace squeezer: collapse every run of spaces/tabs to one space,
// trim each line, keep LFs and every other byte exactly as read.
//
// Only 0x20 (space) and 0x09 (tab) are blanks and only 0x0A ends a line;
// every other byte (BOM, NBSP and the other Unicode spaces, VT, FF,
// U+2028/U+2029, multibyte UTF-8, ...) is ordinary content, so a pure
// byte pass is exact and never decodes anything.
//
// The output is never longer than the input, so compaction happens in
// place in the input buffer (viewed as a Uint8Array, which benchmarks
// faster than Buffer indexing): the write pointer never passes the read
// pointer, and no second buffer is allocated or copied. One state word:
//   0 = at a line start, no content yet (blanks here are dropped)
//   1 = inside a line's content
//   2 = a blank run after content owes one space, paid only if another
//       content byte arrives on the same line (dropped at LF/EOF, which
//       trims line ends and blank-only lines)
// require() rather than import: with no package.json, an import makes
// Node reparse the file as ESM at every start; require skips that.
const inDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const name = readdirSync(inDir)[0];
const buf = readFileSync(inDir + '/' + name);
const u = new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);

let w = 0;
let st = 0;
const n = u.length;
for (let i = 0; i < n; i++) {
  const b = u[i];
  if (b > 32) {
    if (st === 2) u[w++] = 32;
    u[w++] = b;
    st = 1;
  } else if (b === 32 || b === 9) {
    if (st === 1) st = 2;
  } else if (b === 10) {
    u[w++] = 10;
    st = 0;
  } else {
    // Control bytes other than tab/LF (VT, FF, ...) are content.
    if (st === 2) u[w++] = 32;
    u[w++] = b;
    st = 1;
  }
}
writeFileSync(outDir + '/' + name.slice(0, -3) + '.out', buf.subarray(0, w));
